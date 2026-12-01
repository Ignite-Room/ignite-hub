import { useNavigate } from 'react-router-dom';
import { I } from '../ui';

/** Workspace switcher shared by the admin workspaces in the new design. */
export function Workspaces({ current }: { current: 'site' | 'ha' }) {
  const navigate = useNavigate();
  return (
    <div className="ws" role="tablist" aria-label="Workspace">
      <button aria-pressed={current === 'site'} onClick={() => navigate('/admin/site')}><I.globe />Website</button>
      <button aria-pressed={current === 'ha'} onClick={() => navigate('/admin/hackarena')}><I.trophy />HackArena</button>
      <button aria-pressed={false} onClick={() => navigate('/ambassador/admin')}><I.home />Classic</button>
    </div>
  );
}
