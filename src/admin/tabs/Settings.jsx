import { useEffect, useRef, useState } from 'react';
import { CircleCheck, Download, TriangleAlert, Upload } from 'lucide-react';
import { fileSize } from '@/lib/media';
import { api } from '../api';
import { useAdmin } from '../store';
import { Input, PageHead, Panel } from '../ui';

const MIN = 8;

function Password({ onChanged }) {
  const { notify } = useAdmin();
  const [form, setForm] = useState({ current: '', next: '', again: '' });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const set = (key) => (value) => { setForm({ ...form, [key]: value }); setError(''); };
  const submit = async (e) => {
    e.preventDefault();
    if (form.next.length < MIN) return setError(`Use at least ${MIN} characters.`);
    if (form.next !== form.again) return setError('The two new passwords do not match.');
    setBusy(true);
    try {
      await api('/password', { method: 'POST', body: { current: form.current, next: form.next } });
      setForm({ current: '', next: '', again: '' });
      notify('Password changed. Other devices are signed out.');
      onChanged();
    } catch (problem) {
      setError(problem.message);
    } finally {
      setBusy(false);
    }
  };
  return (
    <Panel title="Change password">
      <form onSubmit={submit} className="max-w-md space-y-4">
        <input type="text" name="username" value="nexora-admin" autoComplete="username" readOnly hidden />
        <Input label="Current password" type="password" autoComplete="current-password" required value={form.current} onChange={set('current')} />
        <Input label="New password" type="password" autoComplete="new-password" required value={form.next} onChange={set('next')} hint={`At least ${MIN} characters.`} />
        <Input label="New password again" type="password" autoComplete="new-password" required value={form.again} onChange={set('again')} />
        {error && <p role="alert" className="text-sm text-danger">{error}</p>}
        <button type="submit" className="btn btn-primary" disabled={busy}>{busy ? 'Changing...' : 'Change password'}</button>
      </form>
    </Panel>
  );
}

function Storage() {
  const { content, confirm, notify, fail } = useAdmin();
  const [info, setInfo] = useState(null);
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    let gone = false;
    api('/storage').then((data) => !gone && setInfo(data)).catch((error) => !gone && setInfo({ error: error.message }));
    return () => { gone = true; };
  }, []);
  const unused = info?.media ? info.media.unused + info.files.unused : 0;
  const clean = async () => {
    if (!(await confirm({ title: `Delete ${unused} unused files?`, body: `${info.media.unused} photos or videos and ${info.files.unused} documents are not used anywhere on the site. This cannot be undone.`, action: 'Delete unused files', danger: true }))) return;
    setBusy(true);
    try {
      const done = await api('/storage/clean', { method: 'POST' });
      notify(`Deleted ${done.media} photos or videos and ${done.files} documents`);
      setInfo(await api('/storage'));
    } catch (error) {
      fail(error);
    } finally {
      setBusy(false);
    }
  };
  return (
    <Panel title="Storage" hint="Photos and videos live in your Cloudinary account. Documents are part of the website itself.">
      {!content.cloudReady && <p className="mb-4 text-sm text-danger">Cloudinary keys are missing, so photos cannot be uploaded.</p>}
      {!info && <p className="text-sm text-text-secondary">Checking...</p>}
      {info?.error && <p className="text-sm text-danger">{info.error}</p>}
      {info?.media && (
        <>
          <dl className="grid gap-3 sm:grid-cols-2">
            {[['Photos and videos', info.media], ['Documents', info.files]].map(([name, x]) => (
              <div key={name} className="rounded-xl border border-white/10 bg-white/[0.03] p-4"><dt className="text-sm text-text-secondary">{name}</dt><dd className="mt-1 text-xl font-bold text-white">{x.count} <span className="text-sm font-normal text-text-secondary">{fileSize(x.bytes)}, {x.unused} unused</span></dd></div>
            ))}
          </dl>
          {unused > 0 && <button type="button" className="btn btn-ghost mt-4" disabled={busy} onClick={clean}>{busy ? 'Deleting...' : 'Delete unused files'}</button>}
          <p className="mt-3 text-[13px] text-text-secondary">Anything uploaded in the last 24 hours is never counted as unused.</p>
        </>
      )}
    </Panel>
  );
}

function Database() {
  const { content } = useAdmin();
  return (
    <Panel title="Database">
      {content.database ? (
        <p className="flex items-start gap-2.5 text-sm text-text-secondary"><CircleCheck size={19} className="shrink-0 text-ok" /><span>Connected to Firestore, project <b className="text-white">{content.database}</b>. Every change is saved there.</span></p>
      ) : (
        <p className="flex items-start gap-2.5 text-sm text-text-secondary"><TriangleAlert size={19} className="shrink-0 text-yellow" /><span>Firestore is not connected yet, so changes are saved on this server only. In Firebase, open <b className="text-white">Project settings, Service accounts</b>, choose <b className="text-white">Generate new private key</b>, put the downloaded file in the site's <b className="text-white">data</b> folder and restart. Everything here moves over by itself.</span></p>
      )}
    </Panel>
  );
}

function Backup() {
  const { accept, confirm, notify, fail, reload } = useAdmin();
  const input = useRef(null);
  const restore = async (file) => {
    input.current.value = '';
    if (!file) return;
    let data;
    try {
      data = JSON.parse(await file.text());
    } catch {
      return notify('That file is not a Nexora backup.', true);
    }
    if (!(await confirm({ title: 'Replace everything with this backup?', body: 'All teams, albums, events, blog posts, sponsors and text on the site will be replaced by what is in the file. A copy of the current content is kept on the server.', action: 'Restore backup', danger: true }))) return;
    try {
      await api('/restore', { method: 'POST', body: data });
      accept(await api('/content'));
      notify('Backup restored');
    } catch (error) {
      fail(error);
      reload();
    }
  };
  return (
    <Panel title="Backup" hint="Saves all text, teams, events, blog posts and links in one file. Photos stay in Cloudinary, and documents stay in the server's data folder.">
      <div className="flex flex-wrap gap-2.5">
        <a href="/api/admin/backup" download className="btn btn-ghost"><Download size={17} /> Download backup</a>
        <button type="button" className="btn btn-ghost" onClick={() => input.current.click()}><Upload size={17} /> Restore a backup</button>
        <input ref={input} type="file" accept="application/json,.json" hidden onChange={(e) => restore(e.target.files[0])} />
      </div>
    </Panel>
  );
}

export default function Settings({ onPasswordChanged }) {
  return (
    <>
      <PageHead title="Settings" />
      <div className="space-y-6"><Password onChanged={onPasswordChanged} /><Database /><Storage /><Backup /></div>
    </>
  );
}
