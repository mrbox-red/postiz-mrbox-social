// Viral Starz: italiano per tutti. L'inglese esiste solo su richiesta esplicita (cookie
// `i18next=en`), per mostrare l'app ai revisori delle piattaforme: non si attiva mai dalla
// lingua del browser (vedi apps/frontend/src/proxy.ts).
export const fallbackLng = 'it';
export const languages = [fallbackLng, 'en'];

export const defaultNS = 'translation';
export const cookieName = 'i18next';
export const headerName = 'x-i18next-current-language';
