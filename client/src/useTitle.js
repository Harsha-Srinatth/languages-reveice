import { useEffect } from 'react';

const HOME = 'Roz: daily interview practice for tech roles';
/** Names the browser tab, so history and screen readers can tell pages apart. */
export const useTitle = (title) => useEffect(() => { document.title = title ? `${title} | Roz` : HOME; }, [title]);
