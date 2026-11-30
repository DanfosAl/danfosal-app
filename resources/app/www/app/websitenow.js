// The website's stock status and Lek prices, updated now (owner, 30 Nov 2026): after a delivery is
// booked or a Lek price is saved, Danfosal App on the shop PC runs the website sync's quick part
// (tools/website-sync --website-only) instead of leaving it to the next morning. On the phone or
// the web there is no PC to run it, so the morning sync does it.
import { toast } from './ui.js';

export const canUpdateWebsite = () => !!(window.electronAPI && window.electronAPI.runWebsiteSync);

export async function updateWebsiteNow() {
    if (!canUpdateWebsite()) return null;
    try {
        const r = await window.electronAPI.runWebsiteSync();
        if (!r || !r.ok) {
            toast(`The website wasn't updated now (${(r && r.error) || 'no answer'}). The morning sync will do it.`, { bad: true });
            return r || null;
        }
        const parts = [r.stockChanged ? `${r.stockChanged} stock status${r.stockChanged > 1 ? 'es' : ''}` : '',
            r.pricesChanged ? `${r.pricesChanged} Lek price${r.pricesChanged > 1 ? 's' : ''}` : ''].filter(Boolean);
        if (parts.length) toast(`Website updated: ${parts.join(' and ')}`);
        return r;
    } catch (e) {
        toast(`The website wasn't updated now (${e.message}). The morning sync will do it.`, { bad: true });
        return null;
    }
}
