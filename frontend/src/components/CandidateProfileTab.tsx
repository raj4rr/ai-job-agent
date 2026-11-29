import { FormEvent } from 'react';
import { User } from '../types';

type Props = {
  user: User | null;
  cvLength: number;
  preferredEmployment: string;
  onPreferredEmploymentChange: (v: string) => void;
  onUploadCv: (file: File) => void;
  onSaveProfile: () => void;
};

export function CandidateProfileTab({
  user,
  cvLength,
  preferredEmployment,
  onPreferredEmploymentChange,
  onUploadCv,
  onSaveProfile,
}: Props) {
  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    onSaveProfile();
  }

  return (
    <section className="panel">
      <div className="sectionhead">
        <h2>Candidate profile</h2>
        {user && <span className="muted">{user.email}</span>}
      </div>
      <div className="row" style={{ marginBottom: 12 }}>
        <input id="cvfile" type="file" accept=".pdf,.docx,.txt" />
        <button
          type="button"
          onClick={() => {
            const f = (document.getElementById('cvfile') as HTMLInputElement).files?.[0];
            if (f) onUploadCv(f);
          }}
        >
          Upload CV
        </button>
        <span className="muted">
          {cvLength > 0 ? `CV stored (${cvLength.toLocaleString()} characters)` : 'No CV uploaded yet'}
        </span>
      </div>
      <form onSubmit={handleSubmit}>
        <label htmlFor="prof-employment">Preferred employment</label>
        <input
          id="prof-employment"
          value={preferredEmployment}
          onChange={(e) => onPreferredEmploymentChange(e.target.value)}
          placeholder="Full-time, Contract"
        />
        <button type="submit" className="secondary">Save profile preferences</button>
      </form>
    </section>
  );
}
