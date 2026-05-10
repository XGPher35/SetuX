use anchor_lang::prelude::*;
use anchor_spl::token_interface::Mint;
use spl_tlv_account_resolution::{
    account::ExtraAccountMeta, seeds::Seed, state::ExtraAccountMetaList,
};
use spl_transfer_hook_interface::instruction::{ExecuteInstruction, TransferHookInstruction};

declare_id!("DriFtupJYLTosbwoN8koMbEYSx54aFAVLddWsbksjwg7");

/// SetuX Transfer Hook — On-chain KYC Whitelist Enforcement
///
/// Every transfer of a SetuX invoice token is intercepted by this program.
/// If the receiving wallet is not on the KYC whitelist, the transfer reverts.
/// This ensures only verified institutional PayFi liquidity providers can
/// hold tokenized trade receivables.
#[program]
pub mod setux_transfer_hook {
    use super::*;

    /// Initialize the extra account metas required by the transfer hook.
    /// Called once after deploying the program.
    pub fn initialize_extra_account_meta_list(
        ctx: Context<InitializeExtraAccountMetaList>,
    ) -> Result<()> {
        let account_metas = vec![
            // The whitelist PDA account
            ExtraAccountMeta::new_with_seeds(
                &[
                    Seed::Literal {
                        bytes: b"whitelist".to_vec(),
                    },
                    Seed::AccountKey { index: 0 }, // mint
                ],
                false, // is_signer
                true,  // is_writable
            )?,
        ];

        let account_size = ExtraAccountMetaList::size_of(account_metas.len())? as u64;
        let lamports = Rent::get()?.minimum_balance(account_size as usize);

        let extra_account_meta_list = &ctx.accounts.extra_account_meta_list;
        let mint = &ctx.accounts.mint;

        // Initialize the extra account meta list
        let mut data = extra_account_meta_list.try_borrow_mut_data()?;
        ExtraAccountMetaList::init::<ExecuteInstruction>(&mut data, &account_metas)?;

        msg!("SetuX: Extra account meta list initialized for mint {}", mint.key());
        Ok(())
    }

    /// Add a wallet to the KYC whitelist for a specific mint.
    pub fn add_to_whitelist(
        ctx: Context<ModifyWhitelist>,
        wallet: Pubkey,
    ) -> Result<()> {
        let whitelist = &mut ctx.accounts.whitelist;
        require!(
            whitelist.wallets.len() < 100,
            SetuXError::WhitelistFull
        );
        require!(
            !whitelist.wallets.contains(&wallet),
            SetuXError::AlreadyWhitelisted
        );
        whitelist.wallets.push(wallet);
        msg!("SetuX: Added {} to KYC whitelist", wallet);
        Ok(())
    }

    /// Remove a wallet from the KYC whitelist.
    pub fn remove_from_whitelist(
        ctx: Context<ModifyWhitelist>,
        wallet: Pubkey,
    ) -> Result<()> {
        let whitelist = &mut ctx.accounts.whitelist;
        whitelist.wallets.retain(|w| w != &wallet);
        msg!("SetuX: Removed {} from KYC whitelist", wallet);
        Ok(())
    }

    /// Initialize the whitelist PDA for a mint.
    pub fn initialize_whitelist(
        ctx: Context<InitializeWhitelist>,
    ) -> Result<()> {
        let whitelist = &mut ctx.accounts.whitelist;
        whitelist.mint = ctx.accounts.mint.key();
        whitelist.authority = ctx.accounts.authority.key();
        whitelist.wallets = vec![];
        msg!("SetuX: Whitelist initialized for mint {}", whitelist.mint);
        Ok(())
    }

    /// The transfer hook entrypoint — called by Token-2022 on every transfer.
    /// Checks that the destination wallet is on the KYC whitelist.
    pub fn transfer_hook(
        ctx: Context<TransferHook>,
        _amount: u64,
    ) -> Result<()> {
        let destination = ctx.accounts.destination_token.key();
        let whitelist = &ctx.accounts.whitelist;

        // The mint authority (exporter) is always allowed
        if ctx.accounts.owner.key() == whitelist.authority {
            msg!("SetuX: Transfer allowed — mint authority");
            return Ok(());
        }

        // Check whitelist
        let dest_owner = ctx.accounts.destination_token.owner;
        require!(
            whitelist.wallets.contains(&dest_owner),
            SetuXError::NotWhitelisted
        );

        msg!("SetuX: Transfer allowed — {} is KYC verified", dest_owner);
        Ok(())
    }

    /// Fallback instruction handler for the transfer hook interface.
    /// Required by the spl-transfer-hook-interface spec.
    pub fn fallback<'info>(
        program_id: &Pubkey,
        accounts: &'info [AccountInfo<'info>],
        data: &[u8],
    ) -> Result<()> {
        let instruction = TransferHookInstruction::unpack(data)?;

        match instruction {
            TransferHookInstruction::Execute { amount } => {
                let amount_bytes = amount.to_le_bytes();
                __private::__global::transfer_hook(program_id, accounts, &amount_bytes)
            }
            _ => Err(ProgramError::InvalidInstructionData.into()),
        }
    }
}

// ── Accounts ────────────────────────────────────────────────────────────────

#[derive(Accounts)]
pub struct InitializeExtraAccountMetaList<'info> {
    #[account(mut)]
    pub payer: Signer<'info>,

    /// CHECK: The extra account meta list PDA
    #[account(
        mut,
        seeds = [b"extra-account-metas", mint.key().as_ref()],
        bump,
    )]
    pub extra_account_meta_list: AccountInfo<'info>,

    pub mint: InterfaceAccount<'info, Mint>,
    pub system_program: Program<'info, System>,
}

#[derive(Accounts)]
pub struct InitializeWhitelist<'info> {
    #[account(mut)]
    pub authority: Signer<'info>,

    #[account(
        init,
        payer = authority,
        space = 8 + 32 + 32 + 4 + (32 * 100), // discriminator + mint + authority + vec_len + max 100 pubkeys
        seeds = [b"whitelist", mint.key().as_ref()],
        bump,
    )]
    pub whitelist: Account<'info, Whitelist>,

    pub mint: InterfaceAccount<'info, Mint>,
    pub system_program: Program<'info, System>,
}

#[derive(Accounts)]
pub struct ModifyWhitelist<'info> {
    #[account(
        constraint = authority.key() == whitelist.authority @ SetuXError::Unauthorized
    )]
    pub authority: Signer<'info>,

    #[account(
        mut,
        seeds = [b"whitelist", whitelist.mint.as_ref()],
        bump,
    )]
    pub whitelist: Account<'info, Whitelist>,
}

#[derive(Accounts)]
pub struct TransferHook<'info> {
    /// CHECK: source token account
    pub source_token: AccountInfo<'info>,
    pub mint: InterfaceAccount<'info, Mint>,
    /// CHECK: destination token account
    pub destination_token: AccountInfo<'info>,
    /// CHECK: owner of source
    pub owner: AccountInfo<'info>,
    /// CHECK: extra account meta list
    pub extra_account_meta_list: AccountInfo<'info>,

    #[account(
        seeds = [b"whitelist", mint.key().as_ref()],
        bump,
    )]
    pub whitelist: Account<'info, Whitelist>,
}

// ── State ───────────────────────────────────────────────────────────────────

#[account]
pub struct Whitelist {
    pub mint: Pubkey,
    pub authority: Pubkey,
    pub wallets: Vec<Pubkey>,
}

// ── Errors ──────────────────────────────────────────────────────────────────

#[error_code]
pub enum SetuXError {
    #[msg("Destination wallet is not on the KYC whitelist")]
    NotWhitelisted,
    #[msg("Wallet is already whitelisted")]
    AlreadyWhitelisted,
    #[msg("Whitelist is full (max 100 wallets)")]
    WhitelistFull,
    #[msg("Unauthorized — only whitelist authority can modify")]
    Unauthorized,
}
