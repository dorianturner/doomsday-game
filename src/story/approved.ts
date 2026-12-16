/**
 * The owner's list. Nothing here means nothing has been signed off yet.
 *
 * ONLY THE OWNER ADDS TO THIS LIST. Agents may write drafts, and may take an item off when they change its words.
 *
 * Read everything in docs/CONTENT.md (made by `npm run content`), then add ids here, for example:
 *   'client:pellow', 'power:council', 'stand:harbour', 'day:3'
 *
 * Build with VITE_APPROVED_ONLY=1 to leave every draft out of the game.
 */
export const APPROVED: string[] = [];

export const rules = { approvedOnly: false };
/** Can this be shown? Drafts can, until the owner asks for approved content only. */
export const allowed = (id: string): boolean => !rules.approvedOnly || APPROVED.includes(id);
