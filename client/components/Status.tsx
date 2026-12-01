import { Sigil } from './Sigil';
export const Loading = () => <div className="center" role="status"><span className="spin"><Sigil size={70} lit={3} /></span><p>درها در حال گشوده‌شدن‌اند…</p></div>;
export const ErrorBox = ({ text, retry }: { text: string; retry: () => void }) => <div className="center" role="alert"><p>{text}</p><button className="gold" onClick={retry}>تلاش دوباره</button></div>;
