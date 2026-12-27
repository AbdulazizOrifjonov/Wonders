/** The open half of the owner's key, written by scripts/admin.ts. With it a signature can only be checked, never made, so everybody may read it.
    The other half stays on the owner's computer (data/admin.json, not in git). Empty: no computer has been given the right yet. */
export const DOOR: string = "3EitfNfNiZefSlmyZdZe1ZH9avR0jkvcNWIPCbiiawc";
