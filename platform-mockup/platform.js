// Shared "Viewing as" state across every page in this prototype.
// Persisted in localStorage so switching roles on one page carries over when you navigate —
// this is a static mockup, not a real auth system, so this is the simplest way to demonstrate
// page-level access rules reacting to who's "logged in."

const CS_VIEWERS = ['Jodi Zimmerman', 'Lerato Dlamini', 'Michael van Wyk'];
const CS_VIEWER_KEY = 'cs_mockup_viewer';

function csGetViewer() {
  try {
    const v = localStorage.getItem(CS_VIEWER_KEY);
    return CS_VIEWERS.includes(v) ? v : 'Jodi Zimmerman';
  } catch (e) {
    return 'Jodi Zimmerman';
  }
}

function csSetViewer(v) {
  try { localStorage.setItem(CS_VIEWER_KEY, v); } catch (e) { /* ignore */ }
}

function csIsOwner(v) {
  return (v || csGetViewer()) === 'Jodi Zimmerman';
}

// Wires up a <select id="viewer"> to the shared state and re-runs onChange whenever it
// changes (including on page load, so the page renders correctly for whoever's "logged in").
function csInitViewer(onChange) {
  const sel = document.getElementById('viewer');
  if (!sel) return;
  sel.value = csGetViewer();
  csApplyNavLocks();
  sel.addEventListener('change', () => {
    csSetViewer(sel.value);
    csApplyNavLocks();
    if (onChange) onChange(sel.value);
  });
  if (onChange) onChange(sel.value);
}

// Greys out (but still allows clicking through to) sidebar links marked
// data-restricted="true" when the current viewer isn't Jodi — e.g. Finances, Medical Aids.
function csApplyNavLocks() {
  const owner = csIsOwner();
  document.querySelectorAll('a[data-restricted="true"]').forEach(a => {
    a.classList.toggle('nav-locked', !owner);
    let tag = a.querySelector('.lock-tag');
    if (!owner && !tag) {
      a.insertAdjacentHTML('beforeend', ' <span class="lock-tag">🔒</span>');
    } else if (owner && tag) {
      tag.remove();
    }
  });
}

// Shared master reference list of ICD-10 codes relevant to speech-language pathology —
// curated on icd10-codes.html, referenced (read-only) from Medical Aids when attaching a
// diagnosis code to a scheme's billing code, and from Claims when fixing a missing one.
// Clinically reviewed starting point, not a substitute for Jodi checking it — see
// icd10-codes.html for the "needs clinical review" note.
const CS_ICD10_CODES = [
  { code: 'F80.0',  desc: 'Phonological disorder',                                   category: 'Speech Sound / Articulation' },
  { code: 'F80.1',  desc: 'Expressive language disorder',                             category: 'Language' },
  { code: 'F80.2',  desc: 'Mixed receptive-expressive language disorder',             category: 'Language' },
  { code: 'F80.4',  desc: 'Speech and language development delay due to hearing loss', category: 'Language' },
  { code: 'F80.81', desc: 'Childhood onset fluency disorder (stuttering)',             category: 'Fluency' },
  { code: 'F80.82', desc: 'Social (pragmatic) communication disorder',                category: 'Language' },
  { code: 'F80.89', desc: 'Other developmental disorders of speech and language',     category: 'Language' },
  { code: 'F80.9',  desc: 'Developmental disorder of speech and language, unspecified', category: 'Language' },
  { code: 'F84.0',  desc: 'Autistic disorder',                                        category: 'Complex Communication / AAC' },
  { code: 'R47.01', desc: 'Aphasia',                                                  category: 'Neurological' },
  { code: 'R47.1',  desc: 'Dysarthria and anarthria',                                 category: 'Motor Speech' },
  { code: 'R47.81', desc: 'Slurred speech',                                           category: 'Motor Speech' },
  { code: 'R47.82', desc: 'Fluency disorder in conditions classified elsewhere',       category: 'Fluency' },
  { code: 'R47.89', desc: 'Other speech disturbances',                                category: 'Motor Speech' },
  { code: 'R48.2',  desc: 'Apraxia',                                                  category: 'Motor Speech' },
  { code: 'R13.10', desc: 'Dysphagia, unspecified',                                   category: 'Feeding / Swallowing' },
  { code: 'R13.19', desc: 'Other dysphagia',                                          category: 'Feeding / Swallowing' },
  { code: 'R63.3',  desc: 'Feeding difficulties',                                     category: 'Feeding / Swallowing' },
  { code: 'I69.320', desc: 'Aphasia following cerebral infarction',                   category: 'Neurological / Stroke' },
  { code: 'I69.322', desc: 'Dysarthria following cerebral infarction',                category: 'Neurological / Stroke' },
  { code: 'Z00.0',  desc: 'General exam without complaint (screening)',               category: 'Screening' },
];

// A full-page "you don't have access" block, for pages that are entirely Jodi-only
// (Finances, Medical Aids) — used instead of trying to filter their content down.
function csAccessDeniedHTML(pageName) {
  return `
    <div class="panel">
      <div class="panel-body" style="text-align:center; padding:3rem 1.5rem;">
        <div style="font-size:2rem; margin-bottom:0.5rem;">🔒</div>
        <h2 style="font-size:1.1rem; margin-bottom:0.4rem;">${pageName} is visible to Jodi only</h2>
        <p style="font-size:0.85rem; color:var(--body); max-width:420px; margin:0 auto;">
          Switch "Viewing as" back to Jodi Zimmerman to see this page. Contractors don't have
          access to ${pageName.toLowerCase()}, per the practice's permissions.
        </p>
      </div>
    </div>`;
}
