// Short local date + time for score lists, e.g. "Dec 19, 05:58 PM".
export const when = (iso: string) => new Date(iso).toLocaleString([], { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' });
