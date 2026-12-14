/* =========================================
   MONEY TRACKER APP - STEP 5 (REVIEWED + PRIORITY RULES)
   ========================================= */

const CATEGORIES = ["Income", "Groceries", "Dining", "Bills and Utilities", "Subscriptions", "Transfers", "Transportation", "Shopping", "Health", "Entertainment", "Fees and Interest", "Miscellaneous"];

const CATEGORY_FLOW_MAP = {
  "Income": "Income", "Bills and Utilities": "Fixed Bill", "Subscriptions": "Fixed Bill", "Transfers": "Internal Transfer",
  "Groceries": "Flexible Spending", "Dining": "Flexible Spending", "Transportation": "Flexible Spending",
  "Shopping": "Flexible Spending", "Health": "Flexible Spending", "Entertainment": "Flexible Spending",
  "Fees and Interest": "Flexible Spending", "Miscellaneous": "Flexible Spending"
};

const CATEGORY_COLORS = {
  "Bills and Utilities": { bg: "rgba(0, 229, 255, 0.15)", color: "#00e5ff", border: "rgba(0, 229, 255, 0.4)", glow: "rgba(0, 229, 255, 0.25)" },
  "Groceries": { bg: "rgba(54, 240, 151, 0.15)", color: "#36f097", border: "rgba(54, 240, 151, 0.4)", glow: "rgba(54, 240, 151, 0.25)" },
  "Dining": { bg: "rgba(255, 170, 0, 0.15)", color: "#ffaa00", border: "rgba(255, 170, 0, 0.4)", glow: "rgba(255, 170, 0, 0.25)" },
  "Shopping": { bg: "rgba(255, 0, 85, 0.15)", color: "#ff0055", border: "rgba(255, 0, 85, 0.4)", glow: "rgba(255, 0, 85, 0.25)" },
  "Subscriptions": { bg: "rgba(157, 78, 221, 0.15)", color: "#9d4edd", border: "rgba(157, 78, 221, 0.4)", glow: "rgba(157, 78, 221, 0.25)" },
  "Transportation": { bg: "rgba(0, 119, 255, 0.15)", color: "#0077ff", border: "rgba(0, 119, 255, 0.4)", glow: "rgba(0, 119, 255, 0.25)" },
  "Health": { bg: "rgba(255, 107, 107, 0.15)", color: "#ff6b6b", border: "rgba(255, 107, 107, 0.4)", glow: "rgba(255, 107, 107, 0.25)" },
  "Entertainment": { bg: "rgba(247, 37, 133, 0.15)", color: "#f72585", border: "rgba(247, 37, 133, 0.4)", glow: "rgba(247, 37, 133, 0.25)" },
  "Transfers": { bg: "rgba(114, 9, 183, 0.15)", color: "#7209b7", border: "rgba(114, 9, 183, 0.4)", glow: "rgba(114, 9, 183, 0.25)" },
  "Fees and Interest": { bg: "rgba(255, 84, 0, 0.15)", color: "#ff5400", border: "rgba(255, 84, 0, 0.4)", glow: "rgba(255, 84, 0, 0.25)" },
  "Income": { bg: "rgba(0, 255, 136, 0.15)", color: "#00ff88", border: "rgba(0, 255, 136, 0.4)", glow: "rgba(0, 255, 136, 0.25)" },
  "Miscellaneous": { bg: "rgba(163, 230, 53, 0.15)", color: "#a3e635", border: "rgba(163, 230, 53, 0.4)", glow: "rgba(163, 230, 53, 0.25)" },
  "Other": { bg: "rgba(255, 255, 255, 0.1)", color: "#f0f2f8", border: "rgba(255, 255, 255, 0.2)", glow: "rgba(255, 255, 255, 0.1)" }
};

const CATEGORY_RULES = [
  { contains: "ROUNDUP", category: "Transfers", flow: "Internal Transfer" },
  { contains: "VAULT", category: "Transfers", flow: "Internal Transfer" },
  { contains: "INTEREST", category: "Income", flow: "Income" },
  { contains: "WAL-MART", category: "Groceries", flow: "Flexible Spending" },
  { contains: "WALMART", category: "Groceries", flow: "Flexible Spending" },
  { contains: "SUPERMARKET", category: "Groceries", flow: "Flexible Spending" },
  { contains: "MCDONALD", category: "Dining", flow: "Flexible Spending" },
  { contains: "SONIC", category: "Dining", flow: "Flexible Spending" },
  { contains: "DONUT", category: "Dining", flow: "Flexible Spending" },
  { contains: "PIZZA", category: "Dining", flow: "Flexible Spending" },
  { contains: "TACO", category: "Dining", flow: "Flexible Spending" },
  { contains: "BURGER", category: "Dining", flow: "Flexible Spending" },
  { contains: "RESTAURANT", category: "Dining", flow: "Flexible Spending" },
  { contains: "T-MOBILE", category: "Bills and Utilities", flow: "Fixed Bill" },
  { contains: "TMOBILE", category: "Bills and Utilities", flow: "Fixed Bill" },
  { contains: "MORTGAGE", category: "Bills and Utilities", flow: "Fixed Bill" },
  { contains: "SPOTIFY", category: "Subscriptions", flow: "Fixed Bill" },
  { contains: "PARAMOUNT", category: "Subscriptions", flow: "Fixed Bill" },
  { contains: "APPLE", category: "Subscriptions", flow: "Fixed Bill" },
  { contains: "PEACOCK", category: "Subscriptions", flow: "Fixed Bill" },
  { contains: "LOWES", category: "Shopping", flow: "Flexible Spending" },
  { contains: "SAM'S CLUB", category: "Shopping", flow: "Flexible Spending" }
];

const MAX_BRACKET = 999999999;
const DEFAULT_TAX_STATES = [
  {
    code: 'OK', name: 'Oklahoma',
    brackets: [
      { min: 0, max: 1000, rate: 0.25 },
      { min: 1000, max: 2500, rate: 0.75 },
      { min: 2500, max: 3750, rate: 1.75 },
      { min: 3750, max: 4900, rate: 2.75 },
      { min: 4900, max: 7200, rate: 3.75 },
      { min: 7200, max: MAX_BRACKET, rate: 4.75 }
    ]
  },
  {
    code: 'KS', name: 'Kansas',
    brackets: [
      { min: 0, max: 15000, rate: 3.10 },
      { min: 15000, max: 30000, rate: 5.25 },
      { min: 30000, max: MAX_BRACKET, rate: 5.70 }
    ]
  },
  { code: 'CO', name: 'Colorado', brackets: [{ min: 0, max: MAX_BRACKET, rate: 4.40 }] },
  { code: 'TX', name: 'Texas', brackets: [{ min: 0, max: MAX_BRACKET, rate: 0 }] },
  { code: 'FL', name: 'Florida', brackets: [{ min: 0, max: MAX_BRACKET, rate: 0 }] }
];

const INITIAL_EMPTY_STATE = {
  version: 3,
  accounts: {
    CHECKING: { id: "CHECKING", name: "Joint Checking", verifiedBalance: 0.00 },
    SAVINGS: { id: "SAVINGS", name: "Joint Savings", verifiedBalance: 0.00 }
  },
  vaults: [], pendingItems: [], transactions: [],
  scenarios: [],
  suggestedVaults: [], nicknameRules: [], customRules: [], loans: [], creditCards: [],
  taxStates: JSON.parse(JSON.stringify(DEFAULT_TAX_STATES)),
  selectedState: 'OK'
};

/* ============ DEFAULT THEME ============ */
const DEFAULT_THEME = {
  accentPrimary: '#00e5ff',
  accentSecondary: '#b26bff',
  accentPositive: '#00ff9d',
  accentNegative: '#ff3d71',
  accentPending: '#ffb020',
  bgBase: '#0a0a0f',
  bgSurface: '#12121a',
  bgElevated: '#1a1a26',
  bgHover: '#222233',
  textMain: '#f0f2f8',
  textMuted: '#8a8f9e',
  textDim: '#5a5e6b'
};

class MoneyTrackerApp {
  constructor() {
    this.state = this.loadStateSafe();
    this.activeProfile = this._bootstrapActive || 'Default';
    this.theme = this.loadTheme();
    this.currentTab = 'dashboard';
    this.chartRanges = { checking: 'week', networth: 'year', forecaster: 'year' };
    this.selectedRows = new Set();
    this.calendarMonth = new Date();
    this.currentDrawerDate = null;
    this.resizeTimeout = null;
    this.saveTimeout = null;
    this.searchTimeout = null;
    this.sortState = { col: 'date', asc: false };
    this.compactDensity = false;
    this.searchQuery = '';
    this.stagedFiles = [];
    this.editingStateCode = null;
    this._piManual = false;
    this._settingsTab = 'profiles';
    this.editingRuleIndex = null;
    this._eventsBound = false;
    this.showLockedOnly = false;
    this.spendingRange = 'last_month';
    this.spendingCustom = 30;
    this.upcomingBillsRange = 7;
    this.safeToSpendMode = 'paycheck';
  }

  /* ============ STORAGE HEALTH / TRIM ============ */
  checkStorageHealth() {
    const banner = document.getElementById('storageWarningBanner');
    const used = this.calculateStorageBytes();
    const limit = this.getStorageLimitBytes();
    const pct = (used / limit) * 100;

    document.body.classList.toggle('storage-warn-active', pct >= 85 && !this._bannerDismissed);

    if (!banner) return pct;

    if (pct >= 85 && !this._bannerDismissed) {
      banner.style.display = 'flex';
      banner.classList.toggle('warn', pct < 95);
      banner.classList.toggle('danger', pct >= 95);
      const pctEl = banner.querySelector('.storage-pct');
      const usedEl = banner.querySelector('.storage-used');
      if (pctEl) pctEl.innerText = pct.toFixed(1) + '%';
      if (usedEl) usedEl.innerText = (used / 1024 / 1024).toFixed(2) + ' MB';
    } else {
      banner.style.display = 'none';
    }

    if (pct >= 95 && !this._storageModalShown) {
      this._storageModalShown = true;
      this.openStorageFullModal();
    } else if (pct < 85) {
      this._storageModalShown = false;
    }

    return pct;
  }

  dismissStorageBanner() {
    this._bannerDismissed = true;
    document.body.classList.remove('storage-warn-active');
    const b = document.getElementById('storageWarningBanner');
    if (b) b.style.display = 'none';
  }

  openStorageFullModal() {
    const used = this.calculateStorageBytes();
    const limit = this.getStorageLimitBytes();
    const pct = (used / limit) * 100;
    const templates = this.collapseRecurringForStorage().filter(t => t.isTemplate);
    const curMonths = templates.length
      ? Math.max(...templates.map(t => t.ruleConfig?.maxMonths || 32))
      : 32;

    this.openModal(`
      <div class="modal-overlay active">
        <div class="modal" style="max-width:500px;">
          <h2 style="font-size:1.2rem; font-weight:700; margin-bottom:0.75rem; color:var(--accent-negative);">
            ⚠ Storage Almost Full
          </h2>
          <p style="color:var(--text-muted); font-size:0.9rem; line-height:1.5; margin-bottom:0.75rem;">
            Your browser storage is <strong style="color:var(--accent-negative);">${pct.toFixed(1)}%</strong> full
            (${(used / 1024 / 1024).toFixed(2)} MB of ${(limit / 1024 / 1024).toFixed(0)} MB). New saves may fail soon.
          </p>
          <div style="background:var(--bg-base); border:1px solid var(--border-subtle); border-radius:var(--radius-sm); padding:0.9rem 1rem; margin-bottom:1rem; font-size:0.82rem; line-height:1.5;">
            <div style="font-weight:600; color:var(--accent-primary); margin-bottom:0.4rem;">💡 Suggested fix</div>
            Trim the projection window of recurring items (Spotify, Mortgage, Gas Bill, etc.)
            from the current <strong>${curMonths} months</strong> down to a shorter window.
            <div style="color:var(--text-dim); margin-top:0.5rem;">
              ✓ Your posted / real transactions are never touched<br>
              ✓ Recurring rules (interval, category, amount) are preserved<br>
              ✓ You can re-extend the window anytime by editing a recurring item
            </div>
          </div>
          <div style="display:flex; gap:0.5rem; justify-content:flex-end;">
            <button class="btn" data-action="closeModal">Not Now</button>
            <button class="btn btn-primary" data-action="trimRecurringAndClose">Trim Recurring Now</button>
          </div>
        </div>
      </div>
    `);
  }

  trimRecurringAndClose() {
    const ok = this.trimRecurringToFit();
    this.closeModal();
    this.renderTabContent(this.currentTab);
    this.showToast(ok
      ? '✓ Trimmed — storage is now safe'
      : 'Could not free enough space. Try exporting and deleting unused profiles.');
  }

  trimRecurringToFit() {
    for (let pass = 0; pass < 20; pass++) {
      const pct = this.calculateStorageBytes() / this.getStorageLimitBytes();
      if (pct < 0.70) return true;

      const templates = this.collapseRecurringForStorage().filter(t => t.isTemplate);
      let changed = false;
      templates.forEach(tmpl => {
        if (!tmpl.ruleConfig) tmpl.ruleConfig = {};
        const cur = tmpl.ruleConfig.maxMonths || 32;
        if (cur > 1) {
          tmpl.ruleConfig.maxMonths = Math.max(1, Math.floor(cur * 0.7));
          changed = true;
        }
      });
      if (!changed) return false;

      const nonRec = this.state.transactions.filter(
        t => !(t.status === 'estimated' && t.groupId)
      );
      this.state.transactions = [...nonRec, ...templates];
      this.expandRecurringTemplates();
      if (!this._flushState()) return false;
    }
    return this.calculateStorageBytes() / this.getStorageLimitBytes() < 0.85;
  }

  /* ============================================================
     PROFILES, BACKUP, THEME
     ============================================================ */

  loadTheme() {
    try { return JSON.parse(localStorage.getItem('MONEY_TRACKER_THEME')) || {}; }
    catch (e) { return {}; }
  }
  saveTheme(theme) {
    this.theme = theme;
    localStorage.setItem('MONEY_TRACKER_THEME', JSON.stringify(theme));
  }
  applyTheme(theme) {
    const root = document.documentElement;
    const map = {
      accentPrimary: '--accent-primary',
      accentSecondary: '--accent-secondary',
      accentPositive: '--accent-positive',
      accentNegative: '--accent-negative',
      accentPending: '--accent-pending',
      bgBase: '--bg-base',
      bgSurface: '--bg-surface',
      bgElevated: '--bg-elevated',
      bgHover: '--bg-hover',
      textMain: '--text-main',
      textMuted: '--text-muted',
      textDim: '--text-dim'
    };
    Object.keys(map).forEach(k => {
      if (theme[k]) root.style.setProperty(map[k], theme[k]);
    });
  }

  switchProfile(nameOrBtn) {
    const name = typeof nameOrBtn === 'string' ? nameOrBtn : nameOrBtn?.dataset?.profile;
    if (!name || name === this.activeProfile) return;
    const profiles = this.loadProfiles();
    if (!profiles[name]) { this.showToast(`Profile "${name}" not found`); return; }

    this._flushState();

    const target = profiles[name];
    this.activeProfile = name;
    this.state = target.state;
    this.selectedRows.clear();
    this.searchQuery = '';
    this.showLockedOnly = false;
    this.moneySelectedMonth = null;
    localStorage.setItem('MONEY_TRACKER_ACTIVE_PROFILE', name);

    this.expandRecurringTemplates();
    this.recalculateBalances();
    this.applyCustomRules();
    this.cleanSpotify();
    this.recalculateLoanBalances();
    this.renderTabContent(this.currentTab);
    this.closeModal();
    this.showToast(`Switched to "${name}"`);
  }

  saveProfileAs(name) {
    name = (name || '').trim();
    if (!name) { this.showToast('Enter a profile name'); return; }
    if (/[\\\/:*?"<>|]/.test(name)) {
      this.showToast('Profile name contains invalid characters');
      return;
    }

    const profiles = this.loadProfiles();
    if (profiles[name] && name !== this.activeProfile) {
      if (!confirm(`Profile "${name}" already exists. Overwrite it with the current data?`)) return;
    }

    this._flushState();

    const fresh = this.loadProfiles();
    fresh[name] = {
      state: JSON.parse(JSON.stringify(this.state)),
      savedAt: new Date().toISOString()
    };

    if (!this.saveProfiles(fresh)) return;

    this.activeProfile = name;
    localStorage.setItem('MONEY_TRACKER_ACTIVE_PROFILE', name);
    this.showToast(`Saved as "${name}"`);
    this.openSettingsModal('home');
  }

  deleteProfile(nameOrBtn) {
    const name = typeof nameOrBtn === 'string' ? nameOrBtn : nameOrBtn?.dataset?.profile;
    if (name === this.activeProfile) {
      this.showToast('Cannot delete the active profile. Switch to another first.');
      return;
    }
    if (!confirm(`Are you sure you want to delete the profile "${name}"?`)) return;
    if (!confirm(`DOUBLE CONFIRMATION:\nThis will permanently erase all data, transactions, and settings in the profile "${name}".\n\nAre you absolutely sure?`)) return;

    const profiles = this.loadProfiles();
    delete profiles[name];

    if (this.saveProfiles(profiles)) {
      this.showToast(`Deleted "${name}"`);
    }
    this.openSettingsModal('home');
  }

  exportProfile(name) {
    const profiles = this.loadProfiles();
    const p = profiles[name];
    if (!p) { this.showToast(`Profile "${name}" not found`); return; }

    const blob = new Blob([JSON.stringify(p.state, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${name}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(() => URL.revokeObjectURL(url), 500);
    this.showToast(`Exported "${name}"`);
  }

  exportCurrentProfile() {
    this._flushState();
    const blob = new Blob([JSON.stringify(this._getExportState(), null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${this.activeProfile}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(() => URL.revokeObjectURL(url), 500);
    this.showToast(`Exported "${this.activeProfile}"`);
  }

  async shareProfileFile() {
    try {
      const dataStr = JSON.stringify(this._getExportState());
      const fileName = `${this.activeProfile.replace(/[^a-z0-9]/gi, '_')}_Backup.json`;

      // Create a File object
      const file = new File([dataStr], fileName, { type: 'application/json' });

      // Check if the browser supports sharing files
      if (navigator.canShare && navigator.canShare({ files: [file] })) {
        await navigator.share({
          files: [file],
          title: 'Money Tracker Backup',
          text: 'Here is my Money Tracker data.'
        });
        this.showToast('✅ Shared successfully!');
      } else {
        // Fallback for older desktop browsers
        this.showToast('⚠ Your browser does not support native sharing. Use Export File instead.');
      }
    } catch (err) {
      if (err.name !== 'AbortError') {
        console.error('Share failed:', err);
        this.showToast('❌ Failed to share file');
      }
    }
  }

  triggerImportProfile() {
    const input = document.getElementById('jsonInput');
    input.value = '';
    input.onchange = (e) => this.importProfile(e);
    input.click();
  }

  async importProfile(evt) {
    const file = evt.target.files?.[0];
    if (!file) return;
    try {
      if (file.size > 4_000_000) throw new Error('This backup exceeds the 4 MB import limit.');
      this.restoreProfileCopy(JSON.parse(await file.text()), file.name.replace(/\.json$/i, ''));
    } catch (error) {
      this.showToast(error instanceof SyntaxError ? 'This file is not valid JSON.' : error.message);
    }
  }

  restoreProfileCopy(raw, label = 'Restored backup') {
    const state = normalizeMoneyBackup(raw);
    if (!this._flushState()) throw new Error('Could not save your current profile. Export it before restoring.');
    const profiles = Object.assign(Object.create(null), this.loadProfiles());
    const base = String(label).trim().slice(0, 70) || 'Imported';
    let name = base;
    for (let i = 2; Object.hasOwn(profiles, name) || ['__proto__', 'constructor', 'prototype'].includes(name); i++) name = base + ' (' + i + ')';
    profiles[name] = {state, savedAt: new Date().toISOString()};
    if (!this.saveProfiles(profiles)) throw new Error('Not enough browser storage to restore this copy.');
    this.switchProfile(name);
    this.closeModal(true);
    this.showToast('Restored "' + name + '" as a separate profile.');
  }

  clearCurrentProfileData() {
    if (!confirm(`Clear ALL data in profile "${this.activeProfile}"? This cannot be undone.`)) return;
    if (!confirm('DOUBLE CONFIRMATION: This will permanently reset the current profile.')) return;

    this.state = JSON.parse(JSON.stringify(INITIAL_EMPTY_STATE));
    this.selectedRows.clear();
    this._flushState();
    this.init();
    this.closeModal();
    this.showToast('Current profile data cleared');
  }

  copyRawData() {
    try {
      const dataStr = JSON.stringify(this._getExportState());
      navigator.clipboard.writeText(dataStr).then(() => {
        this.showToast('📋 Data copied! Paste it in an email or note.');
      });
    } catch (e) {
      this.showToast('Failed to copy.');
    }
  }

  async pasteRawData() {
    try {
      const text = await navigator.clipboard.readText();
      if (text.length > 4_000_000) throw new Error('This backup is too large.');
      this.restoreProfileCopy(JSON.parse(text), 'Pasted backup');
    } catch (error) { this.showToast(error instanceof SyntaxError ? 'Clipboard does not contain a valid JSON profile.' : error.message); }
  }

  openTransferModal() {
    // Check if native sharing is supported (mostly on mobile)
    const canShare = navigator.canShare && navigator.canShare({ files: [new File([''], 'test.json', { type: 'application/json' })] });

    this.openModal(`
      <div class="modal-overlay active">
        <div class="modal" style="max-width:480px;">
          <h2 style="font-size:1.2rem; font-weight:700; margin-bottom:0.5rem;">↔️ Transfer Profile</h2>
          <p style="font-size:0.8rem; color:var(--text-muted); margin-bottom:1.5rem; line-height:1.5;">
            Move your data to another device. Pick the method that works best for your setup.
          </p>
          
          <div style="display:flex; flex-direction:column; gap:1rem;">
            
            <!-- NATIVE SHARE (Mobile Best) -->
            ${canShare ? `
            <div style="background:linear-gradient(135deg, rgba(0,229,255,0.1) 0%, var(--bg-base) 100%); padding:1rem; border-radius:var(--radius-md); border:1px solid var(--accent-primary);">
              <div style="font-weight:700; font-size:0.9rem; margin-bottom:0.5rem; color:var(--accent-primary);">📱 Share to Apps</div>
              <div style="font-size:0.75rem; color:var(--text-dim); margin-bottom:0.75rem; line-height:1.4;">
                Open your phone's native share menu to send this file directly to <strong>Discord, Google Drive, iCloud, or Messages</strong>.
              </div>
              <button class="btn btn-sm btn-primary" data-ui-click="h0" style="width:100%;">Share File</button>
            </div>
            ` : ''}

            <!-- FILE TRANSFER -->
            <div style="background:var(--bg-base); padding:1rem; border-radius:var(--radius-md); border:1px solid var(--border-subtle);">
              <div style="font-weight:700; font-size:0.9rem; margin-bottom:0.5rem;">📁 Export / Import File</div>
              <div style="font-size:0.75rem; color:var(--text-dim); margin-bottom:0.75rem; line-height:1.4;">
                Download a <code>.json</code> file. You can drag-and-drop this directly into Discord, or upload it to Google Drive to access it from anywhere.
              </div>
              <div style="display:flex; gap:0.5rem;">
                <button class="btn btn-sm" data-ui-click="h1" style="flex:1;">Export File</button>
                <button class="btn btn-sm" data-ui-click="h2" style="flex:1;">Import File</button>
              </div>
            </div>

            <!-- COPY/PASTE TEXT -->
            <div style="background:var(--bg-base); padding:1rem; border-radius:var(--radius-md); border:1px solid var(--border-subtle);">
              <div style="font-weight:700; font-size:0.9rem; margin-bottom:0.5rem;">📋 Copy & Paste Text</div>
              <div style="font-size:0.75rem; color:var(--text-dim); margin-bottom:0.75rem; line-height:1.4;">
                Paste this into a <strong>Google Doc</strong> or an Email. <em>(Warning: Do not paste into Discord text chat, it will hit the 2000-character limit. Upload the file instead).</em>
              </div>
              <div style="display:flex; gap:0.5rem;">
                <button class="btn btn-sm" data-ui-click="h3" style="flex:1;">Copy Data</button>
                <button class="btn btn-sm" data-ui-click="h4" style="flex:1;">Paste Data</button>
              </div>
            </div>

          </div>

          <div style="margin-top:1.5rem; padding:0.75rem; background:rgba(255,176,32,0.05); border:1px dashed rgba(255,176,32,0.3); border-radius:var(--radius-sm); text-align:center; font-size:0.75rem; color:var(--text-muted);">
            💡 <strong>Pro Tip:</strong> You can also just drag and drop a <code>.json</code> file anywhere on this screen to import it instantly!
          </div>

          <div style="display:flex; justify-content:flex-end; margin-top:1.5rem;">
            <button class="btn btn-sm" data-action="closeModal">Close</button>
          </div>
        </div>
      </div>
    `);
  }

  openSettingsModal(screen = 'home') {
    if (screen instanceof HTMLElement) screen = 'home';

    this._settingsScreen = screen;
    const profiles = this.loadProfiles();
    const activeData = profiles[this.activeProfile];
    const savedAt = activeData ? new Date(activeData.savedAt).toLocaleString() : 'Never';
    const theme = { ...DEFAULT_THEME, ...this.theme };

    let body = '';

    if (screen === 'home') {
      const profileNames = Object.keys(profiles).sort();

      body = `
        <div style="background:linear-gradient(135deg, var(--bg-surface) 0%, var(--bg-base) 100%); border:1px solid var(--border-glow); border-radius:var(--radius-lg); padding:1.5rem; margin-bottom:1.5rem; box-shadow:var(--shadow-glow);">
          <div class="stat-label" style="font-size:0.75rem; letter-spacing:0.1em; margin-bottom:0.25rem;">ACTIVE PROFILE</div>
          <div style="font-size:1.8rem; font-weight:800; color:var(--accent-primary); line-height:1.1; text-shadow:0 0 20px rgba(0,229,255,0.2);">${this.escapeHtml(this.activeProfile)}</div>
          <div style="font-size:0.8rem; color:var(--text-muted); margin-top:4px;">Last saved: ${savedAt}</div>

          <div style="margin-top: 1.25rem; padding-top: 1rem; border-top: 1px solid var(--border-subtle);">
            <div class="stat-label" style="font-size:0.65rem; margin-bottom:0.5rem;">MANAGE PROFILES</div>
            <div style="margin-top:1.25rem; padding:0.85rem 1rem; background:rgba(255,176,32,0.06); border:1px solid rgba(255,176,32,0.25); border-radius:var(--radius-sm); font-size:0.78rem; color:var(--text-muted); line-height:1.5;">
              <div style="font-weight:600; color:var(--accent-pending); margin-bottom:0.35rem;">🔒 Security Notice</div>
              Your data is stored unencrypted in this browser's localStorage.
              <strong>Back up your profile</strong> via the Backups menu and keep it in a password manager.
              Do not use this app on public / shared computers.
            </div>
            <div style="display:flex; flex-direction:column; gap:0.5rem; max-height: 250px; overflow-y:auto; padding-right:4px;">
              ${profileNames.map(p => `
                <div style="display:flex; justify-content:space-between; align-items:center; background:var(--bg-base); padding:0.6rem 0.75rem; border-radius:var(--radius-sm); border:1px solid ${p === this.activeProfile ? 'var(--accent-primary)' : 'var(--border-subtle)'};">
                  <span style="font-weight:600; font-size:0.85rem; color:${p === this.activeProfile ? 'var(--accent-primary)' : 'var(--text-main)'}; white-space:nowrap; overflow:hidden; text-overflow:ellipsis; max-width:50%;">${this.escapeHtml(p)}</span>
                  ${p === this.activeProfile
          ? `<span class="badge badge-posted" style="background:rgba(0,229,255,0.1); color:var(--accent-primary);">ACTIVE</span>`
          : `<div style="display:flex; gap:0.4rem;">
                         <button class="btn btn-sm" data-action="switchProfile" data-profile="${this.escapeHtml(p)}">Switch</button>
                         <button class="btn btn-sm btn-danger" data-action="deleteProfile" data-profile="${this.escapeHtml(p)}" title="Delete Profile">🗑</button>
                       </div>`
        }
                </div>
              `).join('')}
            </div>
          </div>
        </div>

        <div style="display:flex; flex-direction:column; gap:0.75rem;">
          <button class="btn" data-ui-click="h5" style="justify-content:flex-start; padding:1rem; text-align:left; height:auto;">
            <div style="font-size:1.2rem; margin-right:12px;">💾</div>
            <div>
              <div style="font-weight:700; font-size:0.95rem;">Storage</div>
              <div style="font-size:0.75rem; color:var(--text-muted); font-weight:400;">View database usage & limits</div>
            </div>
          </button>

          <button class="btn" data-ui-click="h6" style="justify-content:flex-start; padding:1rem; text-align:left; height:auto;">
            <div style="font-size:1.2rem; margin-right:12px;">📦</div>
            <div>
              <div style="font-weight:700; font-size:0.95rem;">Backups</div>
              <div style="font-size:0.75rem; color:var(--text-muted); font-weight:400;">Export, import, or clear profile</div>
            </div>
          </button>

          <button class="btn" data-ui-click="h7" style="justify-content:flex-start; padding:1rem; text-align:left; height:auto;">
            <div style="font-size:1.2rem; margin-right:12px;">🎨</div>
            <div>
              <div style="font-weight:700; font-size:0.95rem;">Appearance</div>
              <div style="font-size:0.75rem; color:var(--text-muted); font-weight:400;">Theme, colors, and dark mode</div>
            </div>
          </button>
        </div>
      `;
    }

    if (screen !== 'home') {
      const backBtn = `
        <button data-ui-click="h8" style="background:transparent; border:none; color:var(--accent-primary); font-weight:600; font-size:0.85rem; cursor:pointer; padding:0; margin-bottom:1rem; display:flex; align-items:center; gap:6px;">
          ← Back to Profile
        </button>
      `;

      if (screen === 'backup') {
        body = backBtn + `
          <div style="background:var(--bg-base); border:1px solid var(--border-subtle); border-radius:var(--radius-sm); padding:1rem; margin-bottom:1rem;">
            <div class="stat-label" style="font-size:0.65rem; margin-bottom:0.5rem;">BACKUP & RESTORE</div>
            <div style="font-size:0.85rem; color:var(--text-muted); line-height:1.5;">
              Export the current profile as a JSON file, or import a JSON file as a new profile.
            </div>
          </div>
          <div style="display:flex; flex-direction:column; gap:0.6rem;">
            <button class="btn btn-primary" data-ui-click="h1" style="justify-content:flex-start; padding:0.75rem 1rem;">
              📥 <div style="text-align:left;"><div style="font-weight:600;">Export Current Profile</div><div style="font-size:0.7rem; color:var(--text-dim); font-weight:400;">Download "${this.escapeHtml(this.activeProfile)}.json"</div></div>
            </button>
            <button class="btn" data-ui-click="h2" style="justify-content:flex-start; padding:0.75rem 1rem;">
              📤 <div style="text-align:left;"><div style="font-weight:600;">Import JSON as New Profile</div><div style="font-size:0.7rem; color:var(--text-dim); font-weight:400;">Filename becomes the profile name</div></div>
            </button>
            <div style="border-top:1px solid var(--border-subtle); margin-top:0.5rem; padding-top:0.75rem;">
              <button class="btn btn-danger" data-ui-click="h9" style="justify-content:flex-start; padding:0.75rem 1rem; width:100%;">
                🗑 <div style="text-align:left;"><div style="font-weight:600;">Clear Current Profile Data</div><div style="font-size:0.7rem; color:var(--text-dim); font-weight:400;">Wipes "${this.escapeHtml(this.activeProfile)}" — cannot be undone</div></div>
              </button>
            </div>
          </div>
        `;
      }

      if (screen === 'appearance') {
        const picker = (key, label, hint) => `
          <div style="display:flex; align-items:center; gap:0.75rem; padding:0.5rem 0; border-bottom:1px solid var(--border-subtle);">
            <input type="color" id="theme_${key}" value="${theme[key]}"
                   data-ui-input="h0" data-ui-value="${this.escapeHtml(key)}"
                   style="width:44px; height:32px; padding:0; border:1px solid var(--border-subtle); border-radius:6px; cursor:pointer; background:transparent;">
            <div style="flex:1; min-width:0;">
              <div style="font-weight:600; font-size:0.85rem;">${label}</div>
              <div style="font-size:0.7rem; color:var(--text-dim);">${hint}</div>
            </div>
            <span class="mono" style="font-size:0.75rem; color:var(--text-muted);">${theme[key]}</span>
          </div>
        `;

        body = backBtn + `
          <div style="margin-bottom:1rem;">
            <div class="stat-label" style="font-size:0.65rem; margin-bottom:0.5rem;">ACCENTS</div>
            ${picker('accentPrimary', 'Primary Accent', 'Buttons, active tabs, highlights')}
            ${picker('accentSecondary', 'Secondary Accent', 'Vaults, charts, projections')}
            ${picker('accentPositive', 'Positive / Income', 'Green values, gains')}
            ${picker('accentNegative', 'Negative / Expense', 'Red values, losses')}
            ${picker('accentPending', 'Pending', 'Amber badges')}
          </div>
          <div style="margin-bottom:1rem;">
            <div class="stat-label" style="font-size:0.65rem; margin-bottom:0.5rem;">SURFACES</div>
            ${picker('bgBase', 'Background', 'App background')}
            ${picker('bgSurface', 'Surface', 'Cards, panels')}
            ${picker('bgElevated', 'Elevated Surface', 'Dropdowns, buttons')}
            ${picker('bgHover', 'Hover', 'Row hover background')}
          </div>
          <div style="margin-bottom:1rem;">
            <div class="stat-label" style="font-size:0.65rem; margin-bottom:0.5rem;">TEXT</div>
            ${picker('textMain', 'Primary Text', 'Headings, body')}
            ${picker('textMuted', 'Muted Text', 'Labels, secondary')}
            ${picker('textDim', 'Dim Text', 'Tertiary')}
          </div>
          <div style="display:flex; gap:0.5rem; justify-content:flex-end; border-top:1px solid var(--border-subtle); padding-top:1rem;">
            <button class="btn btn-sm" data-ui-click="h10">↺ Reset to Defaults</button>
          </div>
        `;
      }

      if (screen === 'storage') {
        const usedBytes = this.calculateStorageBytes();
        const limitBytes = this.getStorageLimitBytes();
        const pct = Math.min(100, (usedBytes / limitBytes) * 100);
        const displayUsed = (usedBytes / 1024 / 1024).toFixed(2);
        const displayLimit = (limitBytes / 1024 / 1024).toFixed(0);

        let barColor = 'var(--accent-positive)';
        if (pct > 90) barColor = 'var(--accent-negative)';
        else if (pct > 70) barColor = 'var(--accent-pending)';

        body = backBtn + `
          <div style="background:var(--bg-base); border:1px solid var(--border-subtle); border-radius:var(--radius-sm); padding:1.5rem 1rem; margin-bottom:1rem;">
            <div style="display:flex; justify-content:space-between; align-items:flex-end; margin-bottom:0.5rem;">
              <div>
                <div class="stat-label" style="font-size:0.65rem;">DATABASE USAGE</div>
                <div style="font-size:1.4rem; font-weight:700; color:var(--text-main); line-height:1;">
                  ${displayUsed} <span style="font-size:0.8rem; font-weight:400; color:var(--text-muted);">MB / ${displayLimit} MB</span>
                </div>
              </div>
              <div style="font-size:0.8rem; font-weight:600; color:${barColor};">
                ${pct.toFixed(1)}%
              </div>
            </div>
            <div style="height:12px; background:var(--bg-elevated); border-radius:6px; overflow:hidden; border:1px solid var(--border-subtle); margin-top:0.75rem;">
              <div style="height:100%; width:${pct}%; background:${barColor}; box-shadow:0 0 10px ${barColor}; transition:width 0.5s ease;"></div>
            </div>
          </div>
          <div style="background:rgba(0,229,255,0.05); border:1px solid rgba(0,229,255,0.2); border-radius:var(--radius-sm); padding:1rem; font-size:0.85rem; line-height:1.5; color:var(--text-muted);">
            <div style="font-weight:600; color:var(--accent-primary); margin-bottom:0.25rem;">💡 Pro Tip: Switch Browsers for More Space</div>
            Chrome and Safari typically cap local storage at <strong>5 MB</strong>. Firefox currently allows up to <strong>10 MB</strong>. If you are running low on space, try exporting your profiles and opening this app in Firefox to import them.
          </div>
        `;
      }
    }

    this.openModal(`
      <div class="modal-overlay active">
        <div class="modal" style="max-width:560px; padding-bottom:2rem;">
          <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:1.5rem;">
            <h2 style="font-size:1.4rem; font-weight:800; letter-spacing:-0.02em;">⚙ Settings</h2>
            <button class="btn btn-sm" data-action="closeModal">Close</button>
          </div>
          ${body}
        </div>
      </div>
    `);
  }

  previewThemeColor(key, value) {
    const map = {
      accentPrimary: '--accent-primary',
      accentSecondary: '--accent-secondary',
      accentPositive: '--accent-positive',
      accentNegative: '--accent-negative',
      accentPending: '--accent-pending',
      bgBase: '--bg-base',
      bgSurface: '--bg-surface',
      bgElevated: '--bg-elevated',
      bgHover: '--bg-hover',
      textMain: '--text-main',
      textMuted: '--text-muted',
      textDim: '--text-dim'
    };
    if (map[key]) document.documentElement.style.setProperty(map[key], value);

    if (this._themeSaveT) clearTimeout(this._themeSaveT);
    this._themeSaveT = setTimeout(() => {
      const theme = { ...DEFAULT_THEME, ...this.theme };
      Object.keys(DEFAULT_THEME).forEach(k => {
        const el = document.getElementById('theme_' + k);
        if (el) theme[k] = el.value;
      });
      this.saveTheme(theme);
    }, 200);
  }

  resetTheme() {
    if (!confirm('Reset all theme colors to the defaults?')) return;
    this.saveTheme({});
    this.applyTheme(DEFAULT_THEME);
    this.openSettingsModal('appearance');
    this.showToast('Theme reset to defaults');
  }

  calculateStorageBytes() {
    let total = 0;
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i);
      const val = localStorage.getItem(key);
      if (val) {
        total += new Blob([val]).size;
      }
    }
    return total;
  }
  getStorageLimitBytes() {
    const isFirefox = navigator.userAgent.toLowerCase().includes('firefox');
    return isFirefox ? 10 * 1024 * 1024 : 5 * 1024 * 1024;
  }

  loadStateSafe() {
    let profiles = {};
    try { profiles = JSON.parse(localStorage.getItem('MONEY_TRACKER_PROFILES')) || {}; }
    catch (e) { profiles = {}; }

    let activeName = localStorage.getItem('MONEY_TRACKER_ACTIVE_PROFILE');
    if (!activeName || !profiles[activeName]) {
      const keys = Object.keys(profiles);
      activeName = keys.length ? keys[0] : 'Default';
    }

    const legacy = localStorage.getItem('MONEY_TRACKER_STATE_V3');
    if (legacy && !profiles[activeName]?.state) {
      try {
        const parsedLegacy = JSON.parse(legacy);
        profiles[activeName] = {
          state: parsedLegacy,
          savedAt: new Date().toISOString()
        };
        localStorage.setItem('MONEY_TRACKER_PROFILES', JSON.stringify(profiles));
        localStorage.removeItem('MONEY_TRACKER_STATE_V3');
      } catch (e) { console.error('Legacy migration failed:', e); }
    }

    if (!profiles[activeName]) {
      profiles[activeName] = {
        state: JSON.parse(JSON.stringify(INITIAL_EMPTY_STATE)),
        savedAt: new Date().toISOString()
      };
    }
    if (!profiles[activeName].state) {
      profiles[activeName].state = JSON.parse(JSON.stringify(INITIAL_EMPTY_STATE));
    }

    const s = profiles[activeName].state;
    s.vaults = s.vaults || [];
    s.vaults.forEach(v => {
      if (v.startingBalance === undefined) {
        v.startingBalance = parseFloat(v.balance) || 0;
      }
    });
    s.pendingItems = s.pendingItems || [];
    s.transactions = s.transactions || [];
    s.scenarios = s.scenarios || [];
    s.scenarios.forEach(x => { if (!x.type) x.type = 'custom'; });
    s.suggestedVaults = s.suggestedVaults || [];

    s.customRules = s.customRules || s.nicknameRules || [];
    s.customRules.forEach(r => {
      if (!r.category) r.category = '';
      if (r.doesNotContain == null) r.doesNotContain = '';
    });
    delete s.nicknameRules;

    s.loans = s.loans || [];
    s.creditCards = Array.isArray(s.creditCards) ? s.creditCards.filter(c => c && typeof c.id === "string") : [];
    s.accounts = s.accounts || JSON.parse(JSON.stringify(INITIAL_EMPTY_STATE.accounts));
    s.lastImportDate = s.lastImportDate || null;
    if (s.accounts.CHECKING) s.accounts.CHECKING.name = s.accounts.CHECKING.name.replace(/\s+\d{4}$/, '');
    if (s.accounts.SAVINGS) s.accounts.SAVINGS.name = s.accounts.SAVINGS.name.replace(/\s+\d{4}$/, '');
    if (!s.taxStates || !Array.isArray(s.taxStates) || !s.taxStates.length) {
      s.taxStates = JSON.parse(JSON.stringify(DEFAULT_TAX_STATES));
    }
    if (!s.selectedState) s.selectedState = s.taxStates[0]?.code || 'OK';

    this._bootstrapProfiles = profiles;
    this._bootstrapActive = activeName;
    try {
      localStorage.setItem('MONEY_TRACKER_PROFILES', JSON.stringify(profiles));
      localStorage.setItem('MONEY_TRACKER_ACTIVE_PROFILE', activeName);
    } catch (e) {
      console.error('Boot save failed:', e);
      setTimeout(() => alert('Storage is full. Your data may not save. Please export and remove unused profiles.'), 100);
    }

    return s;
  }

  expandRecurringTemplates() {
    const templates = this.state.transactions.filter(
      t => t.status === 'estimated' && t.isTemplate
    );
    if (!templates.length) return;

    // Only keep non-estimated rows AND expanded instances of groups NOT in this pass.
    const templateGroups = new Set(templates.map(t => t.groupId));
    const posted = this.state.transactions.filter(
      t => t.status !== 'estimated' && !t.deletedAt
    );

    const out = this.state.transactions.filter(t => {
      if (t.status !== 'estimated') return true;      // posted rows: keep
      if (t.isTemplate) return false;                 // templates: rebuild below
      return !templateGroups.has(t.groupId);          // other groups' instances: keep
    });

    templates.forEach(tmpl => {
      const cfg = tmpl.ruleConfig || { interval: 1, freq: 'months' };
      const interval = Math.max(1, cfg.interval || 1);
      const freq = cfg.freq || 'months';
      const endType = cfg.endType || (cfg.count != null ? 'count' : 'forever');
      const endVal = cfg.endVal != null ? cfg.endVal : cfg.count;
      const maxMonths = Math.max(1, Math.min(cfg.maxMonths || 32, 32));

      const origin = moneyDate(cfg.startDate) ? cfg.startDate : tmpl.date;
      const baseAmount = this.getRecurringDefaultAmount(tmpl);
      const amountOverrides = cfg.amountOverrides || {};
      const paycheckOverrides = moneyPlain(cfg.paycheckOverrides) ? cfg.paycheckOverrides : {};
      const normalizedDesc = String(tmpl.description || '').trim().toUpperCase();
      const matchesPay = t => t.account === tmpl.account && Math.sign(Number(t.amount)) === (baseAmount < 0 ? -1 : 1)
        && String(t.description || '').trim().toUpperCase() === normalizedDesc;
      // Reserve a matching deposit for the specific adjusted paycheck. It must
      // not cancel a different paycheck whose regular date is in the same month.
      const matchedOverrides = new Set();
      const usedDeposits = new Set();
      for (const [scheduledDate, pay] of Object.entries(paycheckOverrides).sort()) {
        if (!moneyDate(scheduledDate) || !moneyDate(pay?.date) || !Number.isFinite(pay?.amount) || pay.amount <= 0) continue;
        const deposit = posted.find(t => !usedDeposits.has(t) && matchesPay(t) && t.date === pay.date
          && Math.round(Math.abs(Number(t.amount)) * 100) === Math.round(pay.amount * 100));
        if (deposit) {
          usedDeposits.add(deposit);
          matchedOverrides.add(scheduledDate);
        }
      }
      const postedForSchedule = usedDeposits.size ? posted.filter(t => !usedDeposits.has(t)) : posted;
      const dismissedDates = cfg.dismissedDates || [];
      const config = { ...cfg, startDate: origin, baseAmount, amountOverrides,
        dismissedDates: tmpl.reminderDismissed ? [...new Set([...dismissedDates, tmpl.date])] : dismissedDates };
      const startDate = new Date(origin + 'T00:00:00');
      const capDate = new Date(startDate);
      capDate.setMonth(capDate.getMonth() + maxMonths);

      let cur = new Date(startDate);
      let i = 0;

      while (cur <= capDate && i < 200) {
        if (endType === 'until' && endVal && cur > new Date(endVal + 'T00:00:00')) break;
        if (endType === 'count' && endVal && i >= endVal) break;

        const dateStr = `${cur.getFullYear()}-${String(cur.getMonth() + 1).padStart(2, '0')}-${String(cur.getDate()).padStart(2, '0')}`;

        // --- SMART CHECK: HAS THIS BEEN PAID OR SKIPPED? ---
        const override = paycheckOverrides[dateStr];
        const adjusted = moneyDate(override?.date) && Number.isFinite(override?.amount) && override.amount > 0;
        let alreadyPosted = false;

        if (adjusted) {
          alreadyPosted = matchedOverrides.has(dateStr);
        } else if (freq === 'months' || freq === 'years') {
          // For monthly/yearly bills, check if we already paid it this month
          const targetMonth = dateStr.substring(0, 7);
          alreadyPosted = postedForSchedule.some(t =>
            t.account === tmpl.account &&
            t.description.trim().toUpperCase() === tmpl.description.trim().toUpperCase() &&
            t.date.startsWith(targetMonth)
          );
        } else {
          // For weekly/daily bills, only skip if it's the exact same day
          alreadyPosted = postedForSchedule.some(t =>
            t.account === tmpl.account &&
            t.date === dateStr &&
            t.description.trim().toUpperCase() === tmpl.description.trim().toUpperCase()
          );
        }

        // Check if we manually marked this specific occurrence as paid
        const isSkipped = cfg.skippedDates && cfg.skippedDates.includes(dateStr);

        if (!alreadyPosted && !isSkipped) {
          const item = { ...tmpl, id: `${tmpl.groupId}_${i}`, date: adjusted ? override.date : dateStr,
            amount: adjusted ? (baseAmount < 0 ? -override.amount : override.amount) : Object.hasOwn(amountOverrides, dateStr) && Number.isFinite(amountOverrides[dateStr]) ? amountOverrides[dateStr] : baseAmount,
            reminderDismissed: config.dismissedDates.includes(dateStr), ruleConfig: config, isTemplate: false };
          if (adjusted) item.paycheckScheduledDate = dateStr;
          else delete item.paycheckScheduledDate;
          out.push(item);
        }

        if (freq === 'days') cur.setDate(cur.getDate() + interval);
        else if (freq === 'weeks') cur.setDate(cur.getDate() + 7 * interval);
        else if (freq === 'months') cur.setMonth(cur.getMonth() + interval);
        else if (freq === 'years') cur.setFullYear(cur.getFullYear() + interval);
        i++;
      }
    });

    this.state.transactions = out;
  }

  getRecurringDefaultAmount(tx) {
    return Number.isFinite(tx.ruleConfig?.baseAmount) ? tx.ruleConfig.baseAmount : Number(tx.amount) || 0;
  }

  collapseRecurringForStorage() {
    const seen = new Set();
    const out = [];
    for (const t of this.state.transactions) {
      if (t.status === 'estimated' && t.groupId) {
        if (seen.has(t.groupId)) continue;
        seen.add(t.groupId);
        const template = { ...t, id: `${t.groupId}_template`, isTemplate: true,
          amount: this.getRecurringDefaultAmount(t),
          date: moneyDate(t.ruleConfig?.startDate) ? t.ruleConfig.startDate : t.date };
        delete template.paycheckScheduledDate;
        if (t.ruleConfig?.dismissedDates) delete template.reminderDismissed;
        out.push(template);
      } else {
        const c = { ...t };
        delete c.isTemplate;
        out.push(c);
      }
    }
    return out;
  }

  saveState() {
    if (this.saveTimeout) clearTimeout(this.saveTimeout);
    this.saveTimeout = setTimeout(() => this._flushState(), 1200);
  }

  _getExportState() {
    return { ...this.state, transactions: this.collapseRecurringForStorage() };
  }

  _flushState() {
    if (this.saveTimeout) { clearTimeout(this.saveTimeout); this.saveTimeout = null; }
    try {
      const profiles = JSON.parse(localStorage.getItem('MONEY_TRACKER_PROFILES')) || {};
      const compactState = { ...this.state, transactions: this.collapseRecurringForStorage() };
      profiles[this.activeProfile] = {
        state: compactState,
        savedAt: new Date().toISOString()
      };
      localStorage.setItem('MONEY_TRACKER_PROFILES', JSON.stringify(profiles));
      localStorage.setItem('MONEY_TRACKER_ACTIVE_PROFILE', this.activeProfile);
      this.checkStorageHealth();
      return true;
    } catch (e) {
      console.error('Save failed:', e);
      if (String(e).includes('Quota') || String(e).includes('quota')) {
        this.showToast('⚠ Storage full — see banner for options');
        this.checkStorageHealth();
      } else {
        this.showToast('Save failed: ' + e.message);
      }
      return false;
    }
  }

  loadProfiles() {
    try { return JSON.parse(localStorage.getItem('MONEY_TRACKER_PROFILES')) || {}; }
    catch (e) { return {}; }
  }
  saveProfiles(profiles) {
    try {
      localStorage.setItem('MONEY_TRACKER_PROFILES', JSON.stringify(profiles));
      return true;
    } catch (e) {
      console.error('saveProfiles failed:', e);
      this.showToast('⚠ Storage full — could not save profile');
      return false;
    }
  }

  // 1. Logic to guess the amount based on past history
  guessNextAmount(originalTx) {
    const description = originalTx.description;
    const isIncome = originalTx.amount >= 0;

    const pastTxs = this.state.transactions
      .filter(t => t.status !== 'estimated' && !t.deletedAt && t.description.toLowerCase().includes(description.toLowerCase()))
      .sort((a, b) => new Date(b.date) - new Date(a.date))
      .slice(0, 3); // Look at the last 3 occurrences

    if (pastTxs.length === 0) return null;

    const sum = pastTxs.reduce((acc, t) => acc + Math.abs(parseFloat(t.amount) || 0), 0);
    const avg = sum / pastTxs.length;

    // Preserve the sign based on the original transaction
    return isIncome ? avg : -avg;
  }

  // 2. Check for upcoming reminders on load
  checkRecurringReminders() {
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const upcoming = this.state.transactions.filter(t => {
      if (t.status !== 'estimated' || t.deletedAt || t.reminderDismissed || t.isTemplate) return false;

      const txDate = new Date(t.date + 'T00:00:00');
      const diffTime = txDate - today;
      const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

      const cfg = t.ruleConfig || {};
      const reminderDays = cfg.reminderDays !== undefined ? cfg.reminderDays : 3;
      if (reminderDays <= 0) return false;
      return diffDays >= 0 && diffDays <= reminderDays;
    });

    const bell = document.getElementById('notificationBellBtn');
    const badge = document.getElementById('notificationBadge');

    if (upcoming.length > 0) {
      if (bell) bell.style.display = 'inline-flex';
      if (badge) badge.innerText = upcoming.length;
    } else {
      if (bell) bell.style.display = 'none';
    }

    return upcoming;
  }

  openReminderListModal() {
    const upcoming = this.checkRecurringReminders();

    if (upcoming.length === 0) {
      this.showToast('No upcoming reminders.');
      return;
    }

    upcoming.sort((a, b) => new Date(a.date) - new Date(b.date));

    const rows = upcoming.map(tx => `
    <div style="display:flex; justify-content:space-between; align-items:center; background:var(--bg-base); padding:0.75rem 0.9rem; border-radius:var(--radius-sm); border:1px solid var(--border-subtle); margin-bottom:0.5rem; gap:0.5rem;">
      <div style="min-width:0; flex:1;">
        <div style="font-weight:600; font-size:0.9rem;">${this.escapeHtml(tx.description)}</div>
        <div style="font-size:0.75rem; color:var(--text-dim);">Due: ${this.escapeHtml(tx.date)}</div>
      </div>
      <div style="display:flex; align-items:center; gap:0.5rem; flex-shrink:0;">
        <span class="mono" style="font-size:0.9rem; font-weight:700; color:var(--accent-negative);">$${Math.abs(tx.amount).toFixed(2)}</span>
        <button class="btn btn-sm btn-primary" data-ui-click="h11" data-ui-value="${this.escapeHtml(tx.id)}">Review</button>
      </div>
    </div>
  `).join('');

    this.openModal(`
    <div class="modal-overlay active">
      <div class="modal" style="max-width:500px;">
        <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:1rem;">
          <h2 style="font-size:1.2rem; font-weight:700;">🔔 Upcoming Reminders</h2>
          <button class="btn btn-sm" data-action="closeModal">Close</button>
        </div>
        <div style="font-size:0.85rem; color:var(--text-muted); margin-bottom:1rem;">
          These bills are due soon. Click Review to update the amount or dismiss.
        </div>
        ${rows}
      </div>
    </div>
  `);
  }

  // 3. The Reminder Modal UI
  openRecurringReminderModal(txOrId) {
    const tx = typeof txOrId === 'string' ? this.state.transactions.find(t => t.id === txOrId) : txOrId;
    if (!tx) return;

    const guessed = this.guessNextAmount(tx);
    const currentAmount = Math.abs(parseFloat(tx.amount) || 0).toFixed(2);
    const guessStr = guessed ? Math.abs(guessed).toFixed(2) : null;

    this.openModal(`
      <div class="modal-overlay active">
        <div class="modal" style="max-width:480px;">
          <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:1rem;">
            <h2 style="font-size:1.2rem; font-weight:700;">🔔 Upcoming Bill Reminder</h2>
            <button class="btn btn-sm" data-action="closeModal" data-ui-click="h12" data-ui-value="${this.escapeHtml(tx.id)}">✕</button>
          </div>
          
          <p style="font-size:0.9rem; color:var(--text-main); margin-bottom:0.5rem; line-height:1.4;">
            <strong>${this.escapeHtml(tx.description)}</strong> is due on <strong>${this.escapeHtml(tx.date)}</strong>.
          </p>
          
          <div style="background:var(--bg-base); padding:1rem; border-radius:var(--radius-sm); margin-bottom:1rem;">
            <label class="stat-label">Amount ($)</label>
            <input type="number" step="0.01" id="reminderNewAmount" value="${currentAmount}" style="font-size:1.2rem; font-weight:700; color:var(--accent-primary);">
            
            ${guessStr && guessStr !== currentAmount ? `
              <div style="font-size:0.8rem; color:var(--text-muted); margin-top:0.5rem; display:flex; justify-content:space-between; align-items:center;">
                <span>Recent average: <strong>$${guessStr}</strong></span>
                <button class="btn btn-sm" data-ui-click="h13" data-ui-value="${this.escapeHtml(guessStr)}" style="padding:2px 6px; font-size:0.7rem;">Use average</button>
              </div>
            ` : ''}
          </div>

          <div style="display:flex; flex-direction:column; gap:0.5rem;">
            <button class="btn btn-primary" data-ui-click="h14" data-ui-value="${this.escapeHtml(tx.id)}">Save & Update Forever</button>
            <button class="btn" data-ui-click="h15" data-ui-value="${this.escapeHtml(tx.id)}">Change This Time Only</button>
            <button class="btn btn-sm" style="background:transparent; border:none; color:var(--text-muted);" data-ui-click="h12" data-ui-value="${this.escapeHtml(tx.id)}">Ignore this reminder</button>
          </div>
        </div>
      </div>
    `);
  }

  handleReminderAction(txId, mode) {
    const input = document.getElementById('reminderNewAmount');
    if (!input || input.value.trim() === '' || !['once', 'future'].includes(mode)) return;
    const magnitude = Number(input.value);
    if (!Number.isFinite(magnitude) || magnitude < 0) return;

    const tx = this.state.transactions.find(t => t.id === txId && t.status === 'estimated' && !t.isTemplate && !t.deletedAt);
    if (!tx) return;
    const defaultAmount = this.getRecurringDefaultAmount(tx);
    const isExpense = defaultAmount < 0 || (defaultAmount === 0 && tx.category !== 'Income' && tx.flow !== 'Income');
    const newAmt = isExpense && magnitude !== 0 ? -magnitude : magnitude;
    if (!tx.groupId) {
      tx.amount = newAmt;
      tx.reminderDismissed = true;
    } else {
      const config = tx.ruleConfig || {};
      const amountOverrides = { ...config.amountOverrides };
      const paycheckOverrides = { ...config.paycheckOverrides };
      const scheduled = tx.paycheckScheduledDate || tx.date;
      const dismissedDates = [...new Set([...(config.dismissedDates || []), scheduled])];
      if (mode === 'once' && tx.paycheckScheduledDate && magnitude > 0) {
        paycheckOverrides[scheduled] = { date: tx.date, amount: magnitude };
      } else if (mode === 'once') {
        amountOverrides[scheduled] = newAmt;
        if (tx.paycheckScheduledDate) {
          // A zero-amount bill reminder cannot replace a dated paycheck edit.
          return;
        }
      } else delete amountOverrides[scheduled];
      const baseAmount = mode === 'future' ? newAmt : defaultAmount;
      for (const item of this.state.transactions) {
        if (item.groupId !== tx.groupId || item.status !== 'estimated') continue;
        const itemDate = item.paycheckScheduledDate || item.date;
        item.ruleConfig = { ...config, baseAmount, amountOverrides, paycheckOverrides, dismissedDates };
        const adjusted = paycheckOverrides[itemDate]?.amount;
        item.amount = Number.isFinite(adjusted) ? (baseAmount < 0 ? -adjusted : adjusted)
          : Object.hasOwn(amountOverrides, itemDate) ? amountOverrides[itemDate] : baseAmount;
        item.reminderDismissed = dismissedDates.includes(itemDate);
      }
    }

    this.showToast(mode === 'once' ? `Updated this occurrence of ${tx.description}` :
      `Updated the recurring amount for ${tx.description}`);
    this.saveState();
    this.closeModal();
    this.renderTabContent(this.currentTab);
    this.checkRecurringReminders();
    setTimeout(() => this.checkRecurringReminders(), 500);
  }

  dismissReminder(txId) {
    const tx = this.state.transactions.find(t => t.id === txId);
    if (tx) {
      tx.reminderDismissed = true;
      if (tx.groupId && tx.status === 'estimated') {
        const dismissedDates = [...new Set([...(tx.ruleConfig?.dismissedDates || []), tx.paycheckScheduledDate || tx.date])];
        for (const item of this.state.transactions) {
          if (item.groupId === tx.groupId && item.status === 'estimated') {
            item.ruleConfig = { ...item.ruleConfig, dismissedDates };
          }
        }
      }
      this.saveState();
    }
    this.closeModal();
    this.checkRecurringReminders();

    // Check if there are more reminders queued up
    setTimeout(() => this.checkRecurringReminders(), 500);
  }

  init() {
    if (window.location.hash.startsWith('#import=')) {
      history.replaceState(null, '', location.pathname + location.search);
      setTimeout(() => this.showToast('For privacy, import a backup file instead of a profile link.'), 500);
    }
    this.expandRecurringTemplates();
    this.applyTheme({ ...DEFAULT_THEME, ...this.theme });
    this.recalculateBalances();
    this.applyCustomRules();
    this.cleanSpotify();
    this.recalculateLoanBalances();
    this.renderTabContent(this.currentTab);
    this.bindGlobalEvents();
    this.checkStorageHealth();
    setTimeout(() => this._flushState(), 100);
    setTimeout(() => this.checkRecurringReminders(), 500);
  }

  bindGlobalEvents() {
    if (this._eventsBound) return;
    this._eventsBound = true;

    const mobileHeader = window.matchMedia('(max-width: 768px)');
    const headerDisclosures = document.querySelectorAll('.money-header-disclosure');
    const syncHeader = () => headerDisclosures.forEach(item => { item.open = !mobileHeader.matches; });
    syncHeader();
    mobileHeader.addEventListener('change', syncHeader);
    const openDisclosures = () => document.querySelectorAll(mobileHeader.matches
      ? '.money-header-disclosure[open], .checking-actions[open]' : '.checking-actions[open]');
    document.addEventListener('click', (e) => {
      for (const disclosure of openDisclosures()) {
        if (!disclosure.contains(e.target)) disclosure.open = false;
      }
    }, true);
    document.addEventListener('keydown', (e) => {
      if (e.key !== 'Escape') return;
      for (const disclosure of openDisclosures()) {
        if (!disclosure.contains(e.target)) continue;
        e.preventDefault();
        disclosure.open = false;
        disclosure.querySelector('summary')?.focus();
        break;
      }
    }, true);
    document.querySelector('.money-header-actions').addEventListener('click', (e) => {
      if (!mobileHeader.matches || !e.target.closest('button')) return;
      const details = e.currentTarget.closest('details');
      details.open = false;
      details.querySelector('summary')?.focus();
    }, true);

    document.getElementById('tabStrip').addEventListener('click', (e) => {
      const btn = e.target.closest('button[data-tab]');
      if (!btn) return;
      const tool = btn.closest('details');
      if (mobileHeader.matches && tool?.open) {
        tool.open = false;
        tool.querySelector('summary')?.focus();
      }
      this.switchTab(btn.dataset.tab);
    });

    document.body.addEventListener('click', (e) => {
      const actionEl = e.target.closest('[data-action]');
      if (actionEl) {
        const action = actionEl.dataset.action;
        if (action === 'switchTab') {
          e.preventDefault();
          this.switchTab(actionEl.dataset.tab);
          return;
        }
        if (MONEY_UI_ACTIONS.has(action) && typeof this[action] === 'function') {
          e.preventDefault();
          this[action](actionEl);
        }
        return;
      }
      const sortEl = e.target.closest('th[data-sort]');
      if (sortEl) { this.sortTable(sortEl.dataset.sort); return; }
      const lockEl = e.target.closest('[data-toggle-lock]');
      if (lockEl) { this.toggleLock(lockEl.dataset.toggleLock); return; }
      const rangeEl = e.target.closest('[data-chart-range]');
      if (rangeEl) { this.setChartRange(rangeEl.dataset.chartRange); return; }
      const nwEl = e.target.closest('[data-networth-range]');
      if (nwEl) {
        this.chartRanges.networth = nwEl.dataset.networthRange;
        document.querySelectorAll('[data-networth-range]').forEach(b => b.classList.remove('active-mode'));
        nwEl.classList.add('active-mode');
        this.renderCharts(); return;
      }
      const fcEl = e.target.closest('[data-forecaster-range]');
      if (fcEl) {
        this.chartRanges.forecaster = fcEl.dataset.forecasterRange;
        document.querySelectorAll('[data-forecaster-range]').forEach(b => b.classList.remove('active-mode'));
        fcEl.classList.add('active-mode');
        this.renderCharts(); return;
      }
    });

    document.body.addEventListener('change', (e) => {
      const t = e.target;
      if (t.matches('.cat-select')) this.updateRowCategory(t.dataset.txId, t.value);
      else if (t.matches('[data-row-checkbox]')) this.toggleRowSelect(t.dataset.rowCheckbox, t.checked);
      else if (t.matches('#checkingHeaderSelect')) this.selectAllRows('checking', t.checked);
      else if (t.matches('#payState')) {
        this.state.selectedState = t.value;
        this.saveState();
        this.calculatePaycheck();
      }
    });

    document.body.addEventListener('input', (e) => {
      if (e.target.matches('#checkingSearch')) {
        if (this.searchTimeout) clearTimeout(this.searchTimeout);
        this.searchTimeout = setTimeout(() => {
          this.searchQuery = e.target.value.toLowerCase();
          this.renderCheckingTable();
        }, 300);
      }
      if (e.target.matches('#loanPI, #loanEscrow, #loanPaymentFee, #loanCurrentPayment')) {
        this.updateLoanEditorTotal();
      }
      if (e.target.matches('#recAmount, #recInterval')) this.updateRecurringLoanBreakdown();
    });

    window.addEventListener('pagehide', () => { if (this.saveTimeout) this._flushState(); });
    window.addEventListener('resize', () => {
      if (this.resizeTimeout) cancelAnimationFrame(this.resizeTimeout);
      this.resizeTimeout = requestAnimationFrame(() => this.renderCharts());
    });

    document.body.addEventListener('click', (e) => {
      if (e.target.classList.contains('modal-overlay')) {
        this.closeModal();
      }
    });
    // Drag and Drop JSON Import
    window.addEventListener('dragover', (e) => {
      e.preventDefault(); // Prevent browser from opening the file
    });

    window.addEventListener('drop', (e) => {
      e.preventDefault();
      if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
        const file = e.dataTransfer.files[0];
        if (file.name.endsWith('.json') || file.type === 'application/json') {
          // Fake the file input event so we can reuse the existing import logic
          this.importProfile({ target: { files: [file] } });
        }
      }
    });
  }

  switchTab(tabId) {
    if (tabId !== 'calendar' && this.currentDrawerDate) this.closeDrawer();
    this.currentTab = tabId;
    document.querySelectorAll('#tabStrip button[data-tab]').forEach(b => {
      const active = b.dataset.tab === tabId;
      b.classList.toggle('active', active);
      if (active) b.setAttribute('aria-current', 'page');
      else b.removeAttribute('aria-current');
    });
    document.querySelector('.money-tools-trigger')?.classList.toggle(
      'active', !!document.querySelector('.money-tool-links [aria-current="page"]')
    );
    this.renderTabContent(tabId);
  }

  refreshCurrentView() {
    this.renderTabContent(this.currentTab);
    if (this.currentTab === 'calendar' && this.currentDrawerDate) {
      this.openDayDrawer(this.currentDrawerDate);
    }
  }

  renderTabContent(tabId) {
    const main = document.getElementById('mainContent');
    const t = {
      dashboard: () => this.tplDashboard(),
      checking: () => this.tplChecking(),
      savings: () => this.tplSavings(),
      networth: () => this.tplNetworth(),
      debts: () => this.tplDebts(),
      paycheck: () => this.tplPaycheck(),
      calendar: () => this.tplCalendar(),
      forecaster: () => this.tplForecaster(),
      apy: () => this.tplApy()
    };
    main.innerHTML = (t[tabId] || t.checking)();

    try {
      if (tabId === 'dashboard') this.renderDashboardView();
      if (tabId === 'checking') this.renderCheckingView();
      if (tabId === 'savings') this.renderSavingsView();
      if (tabId === 'networth') this.renderNetWorthView();
      if (tabId === 'debts') this.renderDebtsView();
      if (tabId === 'paycheck') this.calculatePaycheck();
      if (tabId === 'calendar') this.renderCalendarView();
      if (tabId === 'forecaster') {
        ForecasterUI.mount(document.getElementById('moneyPlanner'),this);
        this.renderForecaster();
      }
      if (tabId === 'apy') this.updateApySource();
    } catch (e) {
      console.error("Tab render error:", e);
      this.showToast("Render error. Check console.");
    }
    setTimeout(() => { try { this.renderCharts(); } catch (e) { console.error(e); } }, 50);
  }

  tplDashboard() {
    return `
      <section class="view-container active">

        <div id="dashHero" style="margin-bottom:1.25rem;"></div>

        <div class="stat-header" id="dashboardStats"></div><section id="moneyMonthly" class="card money-monthly" aria-label="Monthly cash flow"></section>
        
        <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:1rem; margin-top:1.5rem; flex-wrap:wrap; gap:0.5rem;">
          <h2 style="font-size:1.1rem; font-weight:700; margin:0;">Overview</h2>
          <div style="display:flex; align-items:center; gap:0.5rem;">
            <span style="font-size:0.8rem; color:var(--text-muted);">Timeframe:</span>
            <select id="dashBillRange" data-ui-change="h0" style="width:auto; min-width:130px; padding:0.35rem 0.5rem; font-size:0.8rem; border-radius:var(--radius-sm); background:var(--bg-base); color:var(--text-main); border:1px solid var(--border-subtle);">
              <option value="7" ${this.upcomingBillsRange === 7 ? 'selected' : ''}>Next / Past 1 Week</option>
              <option value="14" ${this.upcomingBillsRange === 14 ? 'selected' : ''}>Next / Past 2 Weeks</option>
              <option value="21" ${this.upcomingBillsRange === 21 ? 'selected' : ''}>Next / Past 3 Weeks</option>
              <option value="28" ${this.upcomingBillsRange === 28 ? 'selected' : ''}>Next / Past 4 Weeks</option>
            </select>
          </div>
        </div>
        
        <!-- Changed to Flexbox for perfect stretching -->
        <div style="display:flex; flex-wrap:wrap; gap:1.5rem;">
          
          <!-- UPCOMING BILLS CARD -->
          <div class="card" style="flex:1; min-width:min(100%, 320px); display:flex; flex-direction:column;">
            <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:1rem;">
              <h3 style="font-size:1rem; font-weight:600; margin:0;">Upcoming Bills</h3>
              <button class="btn btn-sm" data-action="switchTab" data-tab="calendar">Calendar</button>
            </div>
            <div id="dashUpcomingBills" style="flex:1; overflow-y:auto; max-height:420px; padding-right:4px;"></div>
          </div>

          <!-- RECENT ACTIVITY CARD -->
          <div class="card" style="flex:1; min-width:min(100%, 320px); display:flex; flex-direction:column;">
            <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:1rem;">
              <h3 style="font-size:1rem; font-weight:600;">Recent Activity</h3>
              <button class="btn btn-sm" data-action="switchTab" data-tab="checking">View All</button>
            </div>
            <div id="dashRecentActivity" style="flex:1; overflow-y:auto; max-height:420px; padding-right:4px;"></div>
          </div>

          <!-- TOP VAULTS CARD -->
          <div class="card" style="flex:1; min-width:min(100%, 320px); display:flex; flex-direction:column;">
            <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:1rem;">
              <h3 style="font-size:1rem; font-weight:600;">Top Vaults</h3>
              <button class="btn btn-sm" data-action="switchTab" data-tab="savings">Savings</button>
            </div>
            <div id="dashVaults" style="flex:1; overflow-y:auto; max-height:420px; padding-right:4px;"></div>
          </div>

          <!-- SPENDING DONUT -->
          <div class="card" style="flex-basis:100%; width:100%;">
            <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:1rem; flex-wrap:wrap; gap:0.5rem;">
              <h3 style="font-size:1rem; font-weight:600;">Spending by Category</h3>
              <select id="dashSpendingRange" data-ui-change="h1"
                style="width:auto; min-width:150px; padding:0.25rem 0.5rem; font-size:0.75rem; border-radius:var(--radius-sm); background:var(--bg-base); color:var(--text-main); border:1px solid var(--border-subtle);">
                <option value="last_month" ${this.spendingRange === 'last_month' ? 'selected' : ''}>Last Month</option>
                <option value="last_week" ${this.spendingRange === 'last_week' ? 'selected' : ''}>Last Week</option>
                <option value="month_avg" ${this.spendingRange === 'month_avg' ? 'selected' : ''}>Monthly Average</option>
                <option value="week_avg" ${this.spendingRange === 'week_avg' ? 'selected' : ''}>Weekly Average</option>
              </select>
            </div>
            <div class="money-donut-layout">
              <canvas id="dashCategoryDonut" height="220" style="width:100%; display:block;"></canvas>
              <div id="dashCategoryLegend" style="display:grid; grid-template-columns: repeat(auto-fill, minmax(160px, 1fr)); gap:0.4rem;"></div>
            </div>
          </div>

        </div>
      </section>`;
  }

  renderDashboardView() {
    renderMoneyMonthly(this);
    this.renderPaydayPlan();

    const chk = this.getBalances('CHECKING');
    const sav = this.getBalances('SAVINGS');
    const nw = chk.available + sav.available + chk.vaults;

    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const getProjectedBalance = (days) => {
      const targetDate = new Date(today);
      targetDate.setDate(today.getDate() + days);

      const upcoming = this.state.transactions.filter(t => {
        if (t.status !== 'estimated' || t.deletedAt || t.account !== 'CHECKING') return false;
        const txDate = new Date(t.date + 'T00:00:00');
        return txDate >= today && txDate <= targetDate;
      });

      const upcomingTotal = upcoming.reduce((sum, t) => sum + (parseFloat(t.amount) || 0), 0);
      return chk.available + upcomingTotal;
    };

    const proj7 = getProjectedBalance(7);
    const proj14 = getProjectedBalance(14);
    const proj21 = getProjectedBalance(21);
    const proj30 = getProjectedBalance(30);

    const stats = document.getElementById('dashboardStats');
    if (stats) stats.innerHTML = `
      <div class="stat-card">
        <div class="stat-label">Total Net Worth</div>
        <div class="stat-value mono" style="color:var(--accent-positive)">$${nw.toFixed(2)}</div>
        <div class="stat-subtext">Checking + Savings + Vaults</div>
      </div>
      
      <div class="stat-card" style="border-color: rgba(0, 229, 255, 0.3); background: linear-gradient(180deg, rgba(0,229,255,0.05) 0%, var(--bg-surface) 100%);">
        <div class="stat-label" style="margin-bottom:0.5rem;">Projected Checking Balance</div>
        
        <div style="display:flex; justify-content:space-between; margin-bottom:0.25rem; align-items:center;">
           <span style="font-size:0.8rem; color:var(--text-muted);">Next 7 Days</span>
           <span class="mono" style="font-weight:700; color:${proj7 >= 0 ? 'var(--accent-positive)' : 'var(--accent-negative)'};">$${proj7.toFixed(2)}</span>
        </div>
        
        <div style="display:flex; justify-content:space-between; margin-bottom:0.25rem; align-items:center;">
           <span style="font-size:0.8rem; color:var(--text-muted);">Next 14 Days</span>
           <span class="mono" style="font-weight:700; color:${proj14 >= 0 ? 'var(--accent-positive)' : 'var(--accent-negative)'};">$${proj14.toFixed(2)}</span>
        </div>

        <div style="display:flex; justify-content:space-between; margin-bottom:0.25rem; align-items:center;">
           <span style="font-size:0.8rem; color:var(--text-muted);">Next 21 Days</span>
           <span class="mono" style="font-weight:700; color:${proj21 >= 0 ? 'var(--accent-positive)' : 'var(--accent-negative)'};">$${proj21.toFixed(2)}</span>
        </div>
        
        <div style="display:flex; justify-content:space-between; align-items:center; padding-top:0.25rem; border-top:1px dashed var(--border-subtle);">
           <span style="font-size:0.8rem; color:var(--text-muted);">Next 30 Days</span>
           <span class="mono" style="font-weight:700; color:${proj30 >= 0 ? 'var(--accent-positive)' : 'var(--accent-negative)'};">$${proj30.toFixed(2)}</span>
        </div>
      </div>
    `;

    // 1. Upcoming Bills
    const nextWeek = new Date(today);
    nextWeek.setDate(today.getDate() + this.upcomingBillsRange);

    const bills = this.state.transactions.filter(t => {
      if (!this.canMarkBillAsPaid(t)) return false;
      const txDate = new Date(t.date + 'T00:00:00');
      return txDate >= today && txDate <= nextWeek;
    }).sort((a, b) => new Date(a.date) - new Date(b.date));

    const billsEl = document.getElementById('dashUpcomingBills');
    if (billsEl) {
      if (!bills.length) {
        billsEl.innerHTML = '<div style="color:var(--text-muted); font-size:0.85rem; text-align:center; padding:1rem 0;">No bills due in this period. 🎉</div>';
      } else {
        billsEl.innerHTML = bills.map(t => `
          <div style="display:flex; justify-content:space-between; align-items:center; background:var(--bg-base); padding:0.6rem 0.85rem; border-radius:var(--radius-sm); border:1px solid var(--border-subtle); margin-bottom:0.5rem;">
            <div style="min-width:0; flex:1;">
              <div style="font-weight:600; font-size:0.85rem; white-space:nowrap; overflow:hidden; text-overflow:ellipsis;">${this.escapeHtml(t.nickname || t.description)}</div>
              <div style="font-size:0.7rem; color:var(--text-dim);">${this.escapeHtml(t.date)}</div>
            </div>
            <div style="display:flex; align-items:center; gap:0.5rem; flex-shrink:0;">
              <span class="mono" style="font-weight:700; color:var(--accent-negative);">-$${Math.abs(t.amount).toFixed(2)}</span>
              <button class="btn btn-sm" data-ui-click="h16" data-ui-value="${this.escapeHtml(t.id)}" style="padding: 2px 6px; font-size: 11px; background: rgba(0,255,157,0.1); border-color: var(--accent-positive); color: var(--accent-positive);" title="Mark as Paid">✅</button>
            </div>
          </div>
        `).join('');
      }
    }

    // 2. Recent Activity (Filtered by the Timeframe dropdown)
    const pastDate = new Date(today);
    pastDate.setDate(today.getDate() - this.upcomingBillsRange);

    const recent = this.state.transactions
      .filter(t => {
        if (t.status === 'estimated' || t.deletedAt) return false;
        const txDate = new Date(t.date + 'T00:00:00');
        return txDate >= pastDate && txDate <= new Date(); // Included up to end of today
      })
      .sort((a, b) => new Date(b.date) - new Date(a.date))
      .slice(0, 20); // Increased limit to show more history

    const recentEl = document.getElementById('dashRecentActivity');
    if (recentEl) {
      if (!recent.length) {
        recentEl.innerHTML = `<div style="color:var(--text-muted); font-size:0.85rem; text-align:center; padding:1rem 0;">No activity in the past ${this.upcomingBillsRange} days.</div>`;
      } else {
        recentEl.innerHTML = recent.map(t => `
          <div style="display:flex; justify-content:space-between; align-items:center; background:var(--bg-base); padding:0.6rem 0.85rem; border-radius:var(--radius-sm); border:1px solid var(--border-subtle); margin-bottom:0.5rem;">
            <div style="min-width:0;">
              <div style="font-weight:600; font-size:0.85rem; white-space:nowrap; overflow:hidden; text-overflow:ellipsis;">${this.escapeHtml(t.nickname || t.description)}</div>
              <div style="font-size:0.7rem; color:var(--text-dim);">${this.escapeHtml(t.date)} · ${this.escapeHtml(t.category)}</div>
            </div>
            <span class="mono" style="font-weight:700; color:${t.amount < 0 ? 'var(--accent-negative)' : 'var(--accent-positive)'};">$${parseFloat(t.amount).toFixed(2)}</span>
          </div>
        `).join('');
      }
    }

    // 3. Top Vaults
    const vaultsEl = document.getElementById('dashVaults');
    if (vaultsEl) {
      const vaults = [...(this.state.vaults || [])].sort((a, b) => (parseFloat(b.balance) || 0) - (parseFloat(a.balance) || 0)).slice(0, 4);
      const totalVaults = (this.state.vaults || []).reduce((s, v) => s + (parseFloat(v.balance) || 0), 0);

      if (!vaults.length) {
        vaultsEl.innerHTML = '<div style="color:var(--text-muted); font-size:0.85rem; text-align:center; padding:1rem 0;">No vaults created yet.</div>';
      } else {
        vaultsEl.innerHTML = vaults.map(v => {
          const pct = totalVaults > 0 ? (parseFloat(v.balance) / totalVaults) * 100 : 0;
          return `
          <div style="margin-bottom:0.85rem;">
            <div style="display:flex; justify-content:space-between; font-size:0.85rem; margin-bottom:0.35rem;">
              <span style="font-weight:600; white-space:nowrap; overflow:hidden; text-overflow:ellipsis;">${this.escapeHtml(v.name)}</span>
              <span class="mono" style="font-weight:600; color:var(--accent-positive);">$${(parseFloat(v.balance) || 0).toFixed(2)}</span>
            </div>
            <div style="height:6px; background:var(--bg-elevated); border-radius:3px; overflow:hidden;">
              <div style="height:100%; width:${pct}%; background:var(--accent-primary); border-radius:3px;"></div>
            </div>
          </div>`;
        }).join('');
      }
    }

    // 4. Render Donut
    setTimeout(() => this.renderDashDonut(), 30);
  }

  updateDashBillRange(val) {
    this.upcomingBillsRange = parseInt(val);
    this.renderDashboardView();
  }

  canMarkBillAsPaid(t) {
    const amount = Number(t.amount);
    return t.status === 'estimated' && !t.deletedAt && Number.isFinite(amount) && amount < 0
      && !['Income', 'Transfers'].includes(t.category)
      && !['Income', 'Internal Transfer'].includes(t.flow);
  }

  markBillAsPaid(txId) {
    const tx = this.state.transactions.find(t => t.id === txId && this.canMarkBillAsPaid(t));
    if (!tx) return;
    if (tx.groupId) {
      for (const item of this.state.transactions) {
        if (item.groupId !== tx.groupId || item.status !== 'estimated') continue;
        const config = item.ruleConfig || {};
        item.ruleConfig = { ...config, skippedDates: [...new Set([...(config.skippedDates || []), tx.paycheckScheduledDate || tx.date])] };
      }
    }
    this.state.transactions = this.state.transactions.filter(item => item !== tx);

    // Create a real POSTED transaction for today
    this.state.transactions.push({
      id: `tx_${Date.now()}_paid`,
      account: tx.account,
      date: new Date().toISOString().split('T')[0],
      description: tx.description,
      nickname: tx.nickname,
      category: tx.category,
      flow: tx.flow,
      amount: tx.amount,
      status: 'POSTED'
    });

    this.expandRecurringTemplates();
    this.recalculateBalances();
    this.saveState();
    this.refreshCurrentView();
    this.checkRecurringReminders(); // Update the bell badge
    this.showToast(`✅ Marked ${tx.description} as paid`);
  }

  tplChecking() {
    const lockedCount = (this.state.transactions || []).filter(t => t.locked).length;
    const trashCount = (this.state.transactions || []).filter(t => t.deletedAt).length;

    return `
  <section class="view-container active">
    <div class="stat-header" id="checkingStats"></div>
    <div class="card" style="margin-bottom:1.5rem;">
      <div class="money-chart-heading" style="display:flex; justify-content:space-between; align-items:center; margin-bottom:1rem;">
        <h3 style="font-size:1rem; font-weight:600;">Checking Balance History</h3>
        <div style="display:flex; gap:0.5rem; align-items:center;">
          <button class="btn btn-sm" data-action="renderCharts" title="Refresh charts">🔄</button>
          <div style="display:flex; gap:0.5rem;">
            <button class="btn btn-sm chart-mode-btn active-mode" data-chart-range="week">week</button>
            <button class="btn btn-sm chart-mode-btn" data-chart-range="month">month</button>
            <button class="btn btn-sm chart-mode-btn" data-chart-range="year">year</button>
          </div>
        </div>
      </div>
      <canvas id="checkingChart" height="260" style="width:100%; display:block;"></canvas>
    </div>
    <div class="table-toolbar">
      <div class="search-box">
        <input type="text" id="checkingSearch" placeholder="Search transactions..." value="${this.escapeHtml(this.searchQuery)}" title="Search by description, nickname, or category">
      </div>
      <div style="display:flex; gap:0.5rem; flex-wrap:wrap;">
        <button class="btn btn-sm ${this.showLockedOnly ? 'btn-primary' : ''}" data-action="toggleLockedFilter" title="${this.showLockedOnly ? 'Show all transactions' : 'Show only locked transactions'}">🔒 Locked${lockedCount ? ` (${lockedCount})` : ''}</button>
        <button class="btn btn-sm" data-action="openTrashModal" title="View deleted transactions">🗑 Trash${trashCount ? ` (${trashCount})` : ''}</button>
        <button class="btn btn-sm" data-action="toggleDensity" title="Toggle table row height">Toggle Density</button>
        <button class="btn btn-sm" data-action="openRulesModal" title="Manage auto-categorization and nicknaming rules">⚙️ Rules</button>
        <button class="btn btn-sm" data-action="startBankSync" title="Compare bank balance and auto-fill pending">⚖️ Sync Bank</button>
        <button class="btn btn-sm btn-primary" data-action="openAddPendingModal" title="Manually add a pending transaction">+ Add Pending</button>
    </div>
    <div class="table-container card ${this.compactDensity ? 'compact-density' : ''}" style="padding:0;" id="checkingTableContainer">
      <table id="checkingTable">
        <thead><tr>
          <th style="width:40px;"><input type="checkbox" id="checkingHeaderSelect" title="Select all"></th>
          <th data-sort="date" style="width:120px;">Date ${this.sortArrow('date')}</th>
          <th data-sort="description" style="width:auto;">Description ${this.sortArrow('description')}</th>
          <th data-sort="category" style="width:200px;">Category ${this.sortArrow('category')}</th>
          <th class="hide-mobile" style="width:130px;">Flow</th>
          <th data-sort="amount" style="width:120px;">Amount ${this.sortArrow('amount')}</th>
          <th class="hide-mobile" data-sort="balance" style="width:120px;">Balance ${this.sortArrow('balance')}</th>
          <th style="width:130px;">Status</th>
          <th style="width:145px;" title="Actions">Actions</th>
        </tr></thead>
        <tbody id="checkingTableBody"></tbody>
      </table>
    </div>

    <div class="bulk-bar" id="bulkBar">
      <span id="bulkBarCount" style="font-weight:700; font-size:0.8rem; color:var(--accent-primary); margin-right:0.5rem;">0 selected</span>
      <button class="btn btn-sm" data-action="bulkLockSelected" title="Lock all selected transactions">🔒 Lock</button>
      <button class="btn btn-sm" data-action="bulkUnlockSelected" title="Unlock all selected transactions">🔓 Unlock</button>
      <button class="btn btn-sm" data-action="bulkToggleLockSelected" title="Toggle lock state for each selected transaction">↻ Toggle</button>
      <button class="btn btn-sm btn-danger" data-action="bulkSoftDeleteSelected" title="Soft-delete selected (recoverable from Trash)">🗑 Delete</button>
      <button class="btn btn-sm" data-action="clearSelection" title="Deselect all">✕ Clear</button>
    </div>
  </section>`;
  }

  tplSavings() {
    return `
      <section class="view-container active">
        <div class="stat-header" id="savingsStats"></div>
        <div class="card" style="margin-bottom:1rem;">
          <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:1rem;">
            <h3 style="font-size:1rem; font-weight:600;">Vault Balances</h3>
            <div style="display:flex; gap:0.5rem;">
              <button class="btn btn-sm" data-action="recalculateVaultsAndSync" title="Scan history and fix vault balances based on imported transactions">🔄 Sync Vaults</button>
              <button class="btn btn-sm btn-primary" data-action="openVaultModal">+ New Vault</button>
            </div>
          </div>
          <div id="vaultList"></div>
        </div>
        <div class="card">
          <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:1rem;">
            <h3 style="font-size:1rem; font-weight:600;">Savings Ledger</h3>
          </div>
          <div class="table-container" style="border:none;">
            <table><thead><tr><th>Date</th><th>Description</th><th>Category</th><th>Amount</th><th>Status</th></tr></thead>
            <tbody id="savingsTableBody"></tbody></table>
          </div>
        </div>
      </section>`;
  }

  tplNetworth() {
    return `
    <section class="view-container active">
      <div class="stat-header" id="networthStats"></div>
      
      <!-- TREND CHART -->
      <div class="card" style="margin-bottom:1.5rem;">
        <div class="money-chart-heading" style="display:flex; justify-content:space-between; align-items:center; margin-bottom:1rem;">
          <h3 style="font-size:1rem; font-weight:600;">Total Household Position Trend</h3>
          <div style="display:flex; gap:0.5rem; align-items:center;">
            <button class="btn btn-sm" data-action="renderCharts" title="Refresh charts">🔄</button>
            <div style="display:flex; gap:0.5rem;">
              <button class="btn btn-sm chart-mode-btn active-mode" data-networth-range="week">week</button>
              <button class="btn btn-sm chart-mode-btn" data-networth-range="month">month</button>
              <button class="btn btn-sm chart-mode-btn" data-networth-range="year">year</button>
            </div>
          </div>
        </div>
        <canvas id="networthChart" height="260" style="width:100%; display:block;"></canvas>
      </div>

      <!-- NEW BOTTOM GRID -->
      <div style="display:grid; grid-template-columns: repeat(auto-fit, minmax(min(320px, 100%), 1fr)); gap:1.5rem; align-items: start;">
        
        <!-- COMPOSITION CARD -->
        <div class="card">
          <h3 style="font-size:1rem; font-weight:600; margin-bottom:1rem;">Net Worth Composition</h3>
          <div id="networthComposition"></div>
        </div>

        <!-- QUICK STATS (Replaced Roundups) -->
        <div class="card">
          <h3 style="font-size:1rem; font-weight:600; margin-bottom:1rem;">Quick Stats</h3>
          <div id="networthQuickStats"></div>
        </div>
      </div>
    </section>`;
  }

  tplDebts() {
    return `
      <section class="view-container active">
        <div class="stat-header" id="debtStats"></div>
        <div style="display:grid; grid-template-columns: repeat(auto-fit, minmax(min(320px, 100%), 1fr)); gap:1.5rem;">
          <div class="card">
            <div class="mt-debt-header">
              <h3 style="font-size:1rem; font-weight:600;">Your Debts</h3>
              <div class="mt-card-actions">
                <button class="btn btn-sm" data-action="openAddLoanModal">+ Add Loan</button>
                <button class="btn btn-sm btn-primary" data-action="openCreditCardEditor">+ Credit Card</button>
              </div>
            </div>
            <div id="loanList"></div>
            <div id="creditCardList"></div>
          </div>
          <div class="card">
            <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:1rem;">
              <h3 style="font-size:1rem; font-weight:600;">What-If Payoff Simulator</h3>
              <button class="btn btn-sm" data-action="renderCharts" title="Refresh charts">🔄</button>
            </div>
            <div id="loanSimControls"></div>
            <div id="loanSimResults"></div>
            <canvas id="debtChart" height="220" style="width:100%; display:block; margin-top:1rem;"></canvas>
          </div>
        </div>
      </section>`;
  }

  tplPaycheck() {
    const stateOpts = this.state.taxStates.map(s =>
      `<option value="${this.escapeHtml(s.code)}" ${s.code === this.state.selectedState ? 'selected' : ''}>${this.escapeHtml(s.name)} (${this.escapeHtml(s.code)})</option>`
    ).join('');
    return `
    <section class="view-container active">
      <div style="display:grid; grid-template-columns: repeat(auto-fit, minmax(min(300px, 100%), 1fr)); gap:1.5rem;">
        <div class="card">
          <h3 style="font-size:1rem; font-weight:600; margin-bottom:1rem;">Income Details</h3>
          <div style="display:flex; flex-direction:column; gap:0.75rem;">
            <div><label class="stat-label">Hourly Rate ($)</label><input type="number" id="payHourlyRate" value="17" data-ui-input="h1"></div>
            <div><label class="stat-label">Hours per Week</label><input type="number" id="payHours" value="40" data-ui-input="h1"></div>
            <div><label class="stat-label">Days per Week</label><input type="number" id="payDays" value="5" data-ui-input="h1"></div>
            <div><label class="stat-label">Weeks per Year</label><input type="number" id="payWeeks" value="52" data-ui-input="h1"></div>
          </div>
        </div>
        <div class="card">
          <h3 style="font-size:1rem; font-weight:600; margin-bottom:1rem;">Deductions & Taxes</h3>
          <div style="display:flex; flex-direction:column; gap:0.75rem;">
            <div>
              <label class="stat-label">State</label>
              <div style="display:flex; gap:0.5rem; align-items:center;">
                <select id="payState" style="flex:1;">${stateOpts}</select>
                <button class="btn btn-sm" data-action="openTaxBracketModal" title="Manage state tax brackets">⚙️</button>
              </div>
            </div>
            <div><label class="stat-label">Federal Tax Rate (%)</label><input type="number" id="payFederalRate" value="12" data-ui-input="h1"></div>
            <div><label class="stat-label">Monthly Benefits Cost ($)</label><input type="number" id="payBenefits" value="0" data-ui-input="h1"></div>
          </div>
        </div>
      </div>
      <div class="card" style="margin-top:1.5rem;">
        <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:1rem; flex-wrap:wrap; gap:0.5rem;">
          <h3 style="font-size:1rem; font-weight:600;">Paycheck Summary</h3>
          <div style="display:flex; gap:0.5rem; align-items:center;">
            <label class="stat-label" style="margin:0;">Period</label>
            <select id="payPeriod" data-ui-change="h3" style="width:auto; min-width:130px;">
              <option value="weekly">Weekly</option>
              <option value="biweekly" selected>Bi-Weekly</option>
              <option value="monthly">Monthly</option>
              <option value="yearly">Yearly</option>
            </select>
          </div>
        </div>
        <div id="paycheckResults"></div>
      </div>
    </section>`;
  }

  tplCalendar() {
    return `
    <section class="view-container active">
      <div class="calendar-toolbar">
        <nav class="calendar-month-nav" aria-label="Calendar month navigation">
          <button class="btn btn-sm" data-action="changeMonth" data-offset="-1" aria-label="Previous month">‹</button>
          <h2 id="calendarMonthTitle" aria-live="polite"></h2>
          <button class="btn btn-sm" data-action="changeMonth" data-offset="1" aria-label="Next month">›</button>
        </nav>
        <div class="calendar-manage">
          <button class="btn btn-sm" data-action="openManageRecurringModal">Manage recurring</button>
          <button class="btn btn-sm btn-primary" data-action="openRecurringModal">+ Add recurring</button>
        </div>
      </div>
      <section class="calendar-month-view" aria-labelledby="calendarMonthTitle">
        <div class="calendar-grid">
          <div class="calendar-day-header">Sun</div><div class="calendar-day-header">Mon</div>
          <div class="calendar-day-header">Tue</div><div class="calendar-day-header">Wed</div>
          <div class="calendar-day-header">Thu</div><div class="calendar-day-header">Fri</div>
          <div class="calendar-day-header">Sat</div>
        </div>
        <div class="calendar-grid" id="calendarGrid"></div>
        <p class="calendar-month-key">
          <span><i class="calendar-symbol income" aria-hidden="true"></i>Income</span>
          <span><i class="calendar-symbol expense" aria-hidden="true"></i>Expense</span>
          <span><i class="calendar-symbol transfer" aria-hidden="true"></i>Transfer</span>
          <span><i class="calendar-symbol other" aria-hidden="true"></i>Other</span>
        </p>
      </section>
      <div id="calendarMonthSummary"></div>
      <details class="calendar-agenda">
        <summary>List of transactions by day</summary>
        <div class="calendar-mobile-view" id="calendarMobileList"></div>
      </details>
      <div class="card" style="margin-top:1.25rem;">
        <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:1rem;">
          <h3 style="font-size:1rem; font-weight:600;">Cumulative Net Cash Flow</h3>
          <button class="btn btn-sm" data-action="renderCalendarChart" title="Refresh chart">🔄</button>
        </div>
        <canvas id="calendarChart" height="260" style="width:100%; display:block;"></canvas>
        <div style="font-size:0.7rem; color:var(--text-dim); margin-top:0.5rem; text-align:center;">
          Running income minus expenses · Transfers excluded
        </div>
      </div>
    </section>`;
  }

  tplForecaster() {
    return `
    <section class="view-container active">
      <section id="moneyPlanner" aria-label="Checking cash-flow planner"></section>
      <template id="forecasterMonthlyTemplate">
      <details class="mp-details mp-monthly" id="monthlyForecaster">
        <summary>Monthly calculator</summary>
        <p class="mp-muted">Monthly averages use the same scenario switches above. The date graph only uses scheduled or dated changes.</p>
      <div class="card" style="margin-bottom:1.25rem;">
        <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:1rem; flex-wrap:wrap; gap:0.5rem;">
          <h3 style="font-size:1rem; font-weight:600;">Monthly Baseline</h3>
          <button class="btn btn-sm" data-action="syncForecaster">Use upcoming 90 days</button>
        </div>
        <div style="display:grid; grid-template-columns: repeat(auto-fit, minmax(130px, 1fr)); gap:0.75rem;">
          <div><label class="stat-label">AVG INCOME</label>
            <div class="input-currency-wrapper"><span>$</span><input type="number" id="fcAvgIncome" value="0.00" step="0.01" data-ui-input="h2"></div>
          </div>
          <div><label class="stat-label">FIXED EXPENSES</label>
            <div class="input-currency-wrapper"><span>$</span><input type="number" id="fcAvgFixed" value="0.00" step="0.01" data-ui-input="h2"></div>
          </div>
          <div><label class="stat-label">FLEXIBLE SPENDING</label>
            <div class="input-currency-wrapper"><span>$</span><input type="number" id="fcAvgVariable" value="0.00" step="0.01" data-ui-input="h2"></div>
          </div>
        </div>
      </div>
      <div class="forecast-split-grid" id="forecastOutputCards"></div>
      </details>
      </template>
    </section>`;
  }

  tplApy() {
    return `
      <section class="view-container active">
        <div style="display:grid; grid-template-columns: repeat(auto-fit, minmax(min(300px, 100%), 1fr)); gap:1.5rem;">
          <div class="card">
            <h3 style="font-size:1rem; font-weight:600; margin-bottom:1rem;">Simulation Parameters</h3>
            <div style="display:flex; flex-direction:column; gap:0.75rem;">
              <div><label class="stat-label">Starting Balance Source</label>
                <select id="apySource" data-ui-change="h4">
                  <option value="VAULTS">Vault Total</option>
                  <option value="CHECKING">Checking Available</option>
                  <option value="CUSTOM">Custom Amount</option>
                </select>
              </div>
              <div><label class="stat-label">Principal Amount ($)</label><input type="number" id="apyPrincipal" value="1119.74" data-ui-input="h3"></div>
              <div><label class="stat-label">Annual Percentage Yield (APY %)</label><input type="number" step="0.01" id="apyRate" value="3.30" data-ui-input="h3"></div>
              <div><label class="stat-label">Monthly Deposit ($)</label><input type="number" id="apyMonthly" value="200" data-ui-input="h3"></div>
              <div><label class="stat-label">Monthly Withdrawal ($)</label><input type="number" id="apyWithdrawal" value="0" data-ui-input="h3"></div>
              <div><label class="stat-label">Time Horizon (Years)</label><input type="number" id="apyYears" value="5" min="1" max="30" data-ui-input="h3"></div>
            </div>
          </div>
          <div class="card">
            <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:1rem;">
              <h3 style="font-size:1rem; font-weight:600;">Compound Interest Projection</h3>
              <button class="btn btn-sm" data-action="renderCharts" title="Refresh charts">🔄</button>
            </div>
            <canvas id="apyChart" height="220" style="width:100%; display:block;"></canvas>
            <div id="apySummary" style="margin-top:1rem; font-size:0.9rem;"></div>
          </div>
        </div>
      </section>`;
  }

  sortArrow(col) {
    if (this.sortState.col !== col) return '';
    return this.sortState.asc ? '↑' : '↓';
  }

  debouncedPaycheck() {
    if (this._paycheckT) clearTimeout(this._paycheckT);
    this._paycheckT = setTimeout(() => this.calculatePaycheck(), 250);
  }
  debouncedForecaster() {
    if (this._fcT) clearTimeout(this._fcT);
    this._fcT = setTimeout(() => this.renderForecaster(), 250);
  }
  debouncedAPY() {
    if (this._apyT) clearTimeout(this._apyT);
    this._apyT = setTimeout(() => this.renderAPY(), 250);
  }
  debouncedDebtSim() {
    if (this._dsT) clearTimeout(this._dsT);
    this._dsT = setTimeout(() => this.renderDebtSimulation(), 250);
  }

  money(v, opts) {
    const n = parseFloat(v) || 0;
    return '$' + Math.abs(n).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  }

  formatPayoffDate(iso) {
    return new Date(iso + 'T00:00:00Z').toLocaleDateString('en-US', {month:'long',year:'numeric',timeZone:'UTC'});
  }

  getLoanMonths(loan) {
    if (!loan) return 360;
    const t = parseFloat(loan.term || loan.termYears) || 30;
    const u = loan.termUnit || 'years';
    return u === 'years' ? t * 12 : t;
  }

  getLoanPaymentFee(loan) {
    const fee = Number(loan?.paymentFee);
    return Number.isFinite(fee) && fee > 0 ? fee : 0;
  }

  readLoanPaymentFee() {
    const field = document.getElementById('loanPaymentFee');
    if (!field || !field.reportValidity()) return null;
    return field.value === '' ? 0 : Number(field.value);
  }

  getLoanPI(loan) {
    if (!loan) return 0;
    const total = parseFloat(loan.minPayment) || 0;
    const escrow = parseFloat(loan.escrow) || 0;
    const derived = Math.max(0, total - escrow);
    if (derived > 0) return derived;

    const totalMonths = this.getLoanMonths(loan);
    return this.calculatePI(parseFloat(loan.balance) || 0, parseFloat(loan.rate) || 0, totalMonths);
  }

  calculatePI(balance, annualRate, totalMonths) {
    const r = (annualRate / 100) / 12;
    const n = totalMonths;
    if (balance <= 0 || n <= 0) return 0;
    if (r === 0) return balance / n;
    const factor = Math.pow(1 + r, n);
    return balance * r * factor / (factor - 1);
  }

  calculateProgressiveTax(income, brackets) {
    if (!brackets || !brackets.length || income <= 0) return 0;
    let tax = 0;
    for (const b of brackets) {
      if (income <= b.min) break;
      const taxable = Math.min(income, b.max) - b.min;
      if (taxable > 0) tax += taxable * (b.rate / 100);
    }
    return tax;
  }

  renderCheckingView() {
    const bal = this.getBalances('CHECKING');
    const stats = document.getElementById('checkingStats');
    if (stats) stats.innerHTML = `
      <div class="stat-card">
        <div class="stat-label" style="display:flex; justify-content:space-between; align-items:center;">
          <span>Available Balance</span>
          <button class="btn btn-sm" data-action="openEditBalanceModal" data-account="CHECKING" style="padding: 0 6px; height: 22px; font-size: 12px; opacity: 0.7;" title="Set Starting Balance">⚙️</button>
        </div>
        <div class="stat-value mono" style="color:var(--accent-primary)">$${bal.available.toFixed(2)}</div>
        <div class="stat-subtext">Spendable Funds</div>
      </div>
      <div class="stat-card">
        <div class="stat-label">Ledger Balance</div>
        <div class="stat-value mono">$${bal.ledger.toFixed(2)}</div>
        <div class="stat-subtext">$${bal.pending.toFixed(2)} (${this.state.pendingItems.filter(p => p.account === 'CHECKING').length} Pending)</div>
      </div>`;
    this.renderCheckingTable();
  }

  renderCheckingTable() {
    const tbody = document.getElementById('checkingTableBody');
    if (!tbody) return;

    let items;
    if (this.showLockedOnly) {
      // Locked-only view: hide pending items and unlocked rows
      items = this.getFilteredTransactions('CHECKING').filter(t => t.locked);
    } else {
      items = [
        ...this.state.pendingItems.filter(p => p.account === 'CHECKING'),
        ...this.getFilteredTransactions('CHECKING')
      ];
    }

    if (this.searchQuery) {
      const q = this.searchQuery;
      items = items.filter(t =>
        (t.nickname && t.nickname.toLowerCase().includes(q)) ||
        (t.description && t.description.toLowerCase().includes(q)) ||
        (t.category && t.category.toLowerCase().includes(q))
      );
    }

    items.sort((a, b) => {
      let va, vb;
      if (this.sortState.col === 'description') {
        va = a.nickname || a.description || '';
        vb = b.nickname || b.description || '';
      } else {
        va = a[this.sortState.col];
        vb = b[this.sortState.col];
      }
      if (this.sortState.col === 'amount' || this.sortState.col === 'balance') {
        va = parseFloat(va) || 0; vb = parseFloat(vb) || 0;
      }
      if (va < vb) return this.sortState.asc ? -1 : 1;
      if (va > vb) return this.sortState.asc ? 1 : -1;
      return 0;
    });

    const selectable = items.filter(t => t.status !== 'pending');
    const header = document.getElementById('checkingHeaderSelect');
    if (header) header.checked = selectable.length > 0 && selectable.every(i => this.selectedRows.has(i.id));

    const limit = 500;
    const display = items.slice(0, limit);
    let html = display.map(t => this.buildCheckingRow(t)).join('');
    if (items.length === 0 && this.showLockedOnly) {
      html = `<tr><td colspan="9" style="text-align:center; padding:2rem; color:var(--text-muted); font-size:0.85rem;">🔒 No locked transactions yet.<br><span style="font-size:0.75rem;">Open Actions on any row to lock it, then use the 🔒 Locked filter to view them here.</span></td></tr>`;
    } else if (items.length > limit) {
      html += `<tr><td colspan="9" style="text-align:center; padding:1rem; color:var(--text-muted); font-size:0.8rem;">Showing first ${limit} of ${items.length}. Use search to narrow.</td></tr>`;
    }
    tbody.innerHTML = html;

    // Sync bulk bar with selection state after every render
    this.updateBulkBar();
  }

  buildCheckingRow(t) {
    const isPending = t.status === 'pending';
    const colors = CATEGORY_COLORS[t.category] || CATEGORY_COLORS['Miscellaneous'];
    const flow = CATEGORY_FLOW_MAP[t.category] || 'Flexible Spending';
    const dn = t.nickname
      ? `<div style="font-weight:700; color:var(--accent-primary); white-space:nowrap; overflow:hidden; text-overflow:ellipsis; max-width:400px;" title="${this.escapeHtml(t.nickname)}">${this.escapeHtml(t.nickname)}</div>
        <div style="font-size:0.75rem; color:var(--text-dim); white-space:nowrap; overflow:hidden; text-overflow:ellipsis; max-width:400px;" title="${this.escapeHtml(t.description)}">${this.escapeHtml(t.description)}</div>`
      : `<div style="font-weight:600; white-space:nowrap; overflow:hidden; text-overflow:ellipsis; max-width:400px;" title="${this.escapeHtml(t.description)}">${this.escapeHtml(t.description)}</div>`;

    if (isPending) {
      return `<tr data-tx-row="${this.escapeHtml(t.id)}">
      <td></td>
      <td class="mono">${this.escapeHtml(t.date)}</td>
      <td>${dn}</td>
      <td><span style="font-size:0.75rem; color:var(--text-muted)">${this.escapeHtml(t.category || '—')}</span></td>
      <td><span style="font-size:0.75rem; color:var(--text-muted)">${flow}</span></td>
      <td class="mono" style="color:${t.amount < 0 ? 'var(--accent-negative)' : 'var(--accent-positive)'}">$${(parseFloat(t.amount) || 0).toFixed(2)}</td>
      <td class="mono" style="color:var(--text-muted)" title="Pending items don't have a posted balance">—</td>
      <td style="text-align:center;"><span class="badge badge-pending" title="This transaction has not cleared the bank yet.">PENDING</span></td>
      <td>${this.buildCheckingActions(t)}</td>
    </tr>`;
    }

    const catOpts = CATEGORIES.map(c => `<option value="${c}" ${t.category === c ? 'selected' : ''}>${c}</option>`).join('');
    return `<tr data-tx-row="${this.escapeHtml(t.id)}">
    <td><input type="checkbox" aria-label="Select ${this.escapeHtml(t.nickname || t.description || 'transaction')}" data-row-checkbox="${this.escapeHtml(t.id)}" ${this.selectedRows.has(t.id) ? 'checked' : ''}></td>
    <td class="mono">${this.escapeHtml(t.date)}</td>
    <td>${dn}</td>
    <td title="Manually changing this will lock the row from auto-rules."><div class="cat-select-wrapper" style="--cat-bg:${colors.bg}; --cat-color:${colors.color}; --cat-border:${colors.border}; --cat-glow:${colors.glow};">
      <select class="cat-select" aria-label="Category for ${this.escapeHtml(t.nickname || t.description || 'transaction')}" data-tx-id="${this.escapeHtml(t.id)}">${catOpts}</select>
    </div></td>
    <td><span style="font-size:0.75rem; color:var(--text-muted)">${flow}</span></td>
    <td class="mono" style="color:${t.amount < 0 ? 'var(--accent-negative)' : 'var(--accent-positive)'}">$${(parseFloat(t.amount) || 0).toFixed(2)}</td>
    <td class="mono">$${(parseFloat(t.balance) || 0).toFixed(2)}</td>
    <td style="text-align:center;"><span class="badge badge-posted" title="Transaction has cleared.">${t.status || 'POSTED'}</span></td>
    <td>${this.buildCheckingActions(t)}</td>
  </tr>`;
  }

  buildCheckingActions(t) {
    const id = this.escapeHtml(t.id);
    const label = this.escapeHtml(t.nickname || t.description || 'transaction');
    const pending = t.status === 'pending';
    const lockLabel = t.locked ? 'Unlock auto-rules' : 'Lock from auto-rules';
    return `<details class="checking-actions">
      <summary class="btn btn-sm" aria-label="Actions for ${label}">Actions${pending ? '' : ` <span class="checking-lock-indicator" ${t.locked ? '' : 'hidden'} title="Locked from auto-rules" aria-hidden="true">🔒</span>`}</summary>
      <div class="checking-actions-list">
        ${pending
          ? `<button class="btn btn-sm" type="button" data-action="clearPendingItem" data-tx-id="${id}">Mark as posted</button>
             <button class="btn btn-sm" type="button" data-action="hardDeletePending" data-tx-id="${id}">Delete permanently</button>`
          : `<button class="btn btn-sm" type="button" data-toggle-lock="${id}">${lockLabel}</button>
             <button class="btn btn-sm" type="button" data-action="softDeleteTransaction" data-tx-id="${id}">Move to Trash</button>`}
      </div>
    </details>`;
  }

  renderSavingsView() {
    const bal = this.getBalances('SAVINGS');
    const totalSavings = bal.available + bal.vaults; // This combines your ledger and vaults

    const stats = document.getElementById('savingsStats');
    if (stats) stats.innerHTML = `
        <div class="stat-card">
          <div class="stat-label" style="display:flex; justify-content:space-between; align-items:center;">
            <span>Total Savings Balance</span>
            <button class="btn btn-sm" data-action="openEditBalanceModal" data-account="SAVINGS" style="padding: 0 6px; height: 22px; font-size: 12px; opacity: 0.7;" title="Set Starting Balance">⚙️</button>
          </div>
          <div class="stat-value mono" style="color:var(--accent-primary)">$${totalSavings.toFixed(2)}</div>
          <div class="stat-subtext">Ledger + Vaults Combined</div>
        </div>
        
        <div class="stat-card">
          <div class="stat-label">Unassigned Cash</div>
          <div class="stat-value mono">$${bal.ledger.toFixed(2)}</div>
          <div class="stat-subtext">Available to move to a vault</div>
        </div>
    
        <div class="stat-card">
          <div class="stat-label">Total Vault Earmarks</div>
          <div class="stat-value mono" style="color:var(--accent-secondary)">$${bal.vaults.toFixed(2)}</div>
          <div class="stat-subtext">Earmarked funds</div>
        </div>`;

    const vc = document.getElementById('vaultList');
    if (vc) {
      if ((this.state.vaults || []).length === 0) {
        vc.innerHTML = '<div style="color:var(--text-muted); padding:1rem 0; text-align:center;">No vaults yet. Click "+ New Vault".</div>';
      } else {
        vc.innerHTML = this.state.vaults.map(v => `
            <div style="display:flex; justify-content:space-between; align-items:center; padding:0.6rem 0; border-bottom:1px solid var(--border-subtle); gap:0.5rem;">
              <div style="min-width:0;">
                <div style="font-weight:600;">${this.escapeHtml(v.name)}</div>
                <div style="font-size:0.75rem; color:var(--text-dim)">Earmarked Sub-balance</div>
              </div>
              <div style="display:flex; align-items:center; gap:0.5rem; flex-shrink:0;">
                <span class="mono" style="font-size:1rem; font-weight:700; background:var(--bg-base); padding:0.3rem 0.75rem; border-radius:var(--radius-sm); border:1px solid var(--border-subtle); min-width:90px; text-align:right;">$${(parseFloat(v.balance) || 0).toFixed(2)}</span>
                <button class="btn btn-sm" data-action="openVaultTransferModal" data-vault-id="${this.escapeHtml(v.id)}" title="Transfer money into this vault">💸</button>
                <button class="btn btn-sm" data-action="openEditVaultModal" data-vault-id="${this.escapeHtml(v.id)}" title="Edit vault name or balance">⚙️</button>
              </div>
            </div>`).join('');
      }
    }
    this.renderSavingsTable();
  }

  renderSavingsTable() {
    const tbody = document.getElementById('savingsTableBody');
    if (!tbody) return;
    const items = this.getFilteredTransactions('SAVINGS').slice(0, 200);
    tbody.innerHTML = items.map(t => `
      <tr>
        <td class="mono">${this.escapeHtml(t.date)}</td>
        <td>${this.escapeHtml(t.nickname || t.description)}</td>
        <td>${this.escapeHtml(t.category)}</td>
        <td class="mono" style="color:${t.amount < 0 ? 'var(--accent-negative)' : 'var(--accent-positive)'}">$${(parseFloat(t.amount) || 0).toFixed(2)}</td>
        <td><span class="badge badge-posted">${t.status || 'POSTED'}</span></td>
      </tr>`).join('');
  }

  renderNetWorthView() {
    const chk = this.getBalances('CHECKING');
    const sav = this.getBalances('SAVINGS');
    
    // Calculate total debt from loans
    const totalDebt = (this.state.loans || []).reduce((sum, l) => sum + (parseFloat(l.balance) || 0), 0)
      + (this.state.creditCards || []).reduce((sum, c) => sum + MoneyCards.balance(c), 0);
    
    // Net worth = Assets - Liabilities
    const totalAssets = chk.available + sav.available + chk.vaults;
    const nw = totalAssets - totalDebt;

    // Top Stats
    const stats = document.getElementById('networthStats');
    if (stats) {
      // Calculate change (comparing to 30 days ago)
      const thirtyDaysAgo = new Date();
      thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
      
      // Simplistic change calculation based on current transaction history
      let pastNetWorth = totalAssets; 
      // (A deeper calculation would iterate through transactions to find exact 30-day ago balance, 
      // but for now we will just show the current total to avoid breaking the chart logic).

      stats.innerHTML = `
        <div class="stat-card">
          <div class="stat-label">Total Household Net Worth</div>
          <div class="stat-value mono" style="color:${nw >= 0 ? 'var(--accent-positive)' : 'var(--accent-negative)'}">$${nw.toFixed(2)}</div>
          <div class="stat-subtext">Total Assets minus Total Liabilities</div>
        </div>
        <div class="stat-card">
          <div class="stat-label">Total Assets</div>
          <div class="stat-value mono">$${totalAssets.toFixed(2)}</div>
          <div class="stat-subtext">Checking + Savings + Vaults</div>
        </div>
        <div class="stat-card">
          <div class="stat-label">Total Liabilities</div>
          <div class="stat-value mono" style="color:var(--accent-negative)">$${totalDebt.toFixed(2)}</div>
          <div class="stat-subtext">Active Loans & Debts</div>
        </div>
      `;
    }

    // Composition Breakdown
    const compEl = document.getElementById('networthComposition');
    if (compEl) {
      const items = [
        { label: 'Checking', val: chk.available, color: 'var(--accent-primary)' },
        { label: 'Savings', val: sav.available, color: 'var(--accent-secondary)' },
        { label: 'Vaults', val: chk.vaults, color: '#36f097' },
        { label: 'Debt', val: totalDebt, color: 'var(--accent-negative)' }
      ];

      compEl.innerHTML = items.map(item => {
        const pct = totalAssets > 0 ? (item.val / totalAssets) * 100 : 0;
        // Cap the visual bar at 100% just in case debt exceeds assets
        const visualPct = Math.min(100, pct); 
        
        return `
        <div style="margin-bottom:1rem;">
          <div style="display:flex; justify-content:space-between; font-size:0.85rem; margin-bottom:0.35rem;">
            <span style="color:var(--text-muted);">${item.label}</span>
            <span class="mono" style="font-weight:600; color:${item.color};">$${item.val.toFixed(2)}</span>
          </div>
          <div style="height:8px; background:var(--bg-elevated); border-radius:4px; overflow:hidden;">
            <div style="height:100%; width:${visualPct}%; background:${item.color}; border-radius:4px; transition:width 0.5s ease;"></div>
          </div>
        </div>`;
      }).join('');
    }

    // Quick Stats
    const roundups = this.state.transactions.filter(t => t.status !== 'estimated' && !t.deletedAt && t.description && t.description.toLowerCase().includes('roundup'));
    const rt = roundups.reduce((s, t) => s + Math.abs(parseFloat(t.amount) || 0), 0);
    
    const qsEl = document.getElementById('networthQuickStats');
    if (qsEl) {
      qsEl.innerHTML = `
        <div style="display:flex; flex-direction:column; gap:1rem;">
          <div style="background:var(--bg-base); padding:1rem; border-radius:var(--radius-sm); border:1px solid var(--border-subtle);">
            <div class="stat-label">Roundup Sweeps</div>
            <div class="mono" style="font-size:1.4rem; font-weight:700; color:var(--accent-positive);">$${rt.toFixed(2)}</div>
            <div style="font-size:0.75rem; color:var(--text-muted); margin-top:0.25rem;">Total swept from ${roundups.length} transactions</div>
          </div>
          <div style="background:var(--bg-base); padding:1rem; border-radius:var(--radius-sm); border:1px solid var(--border-subtle);">
            <div class="stat-label">Savings Rate</div>
            <div class="mono" style="font-size:1.4rem; font-weight:700; color:var(--accent-secondary);">
              ${totalAssets > 0 ? ((sav.available + chk.vaults) / totalAssets * 100).toFixed(1) : '0.0'}%
            </div>
            <div style="font-size:0.75rem; color:var(--text-muted); margin-top:0.25rem;">Percentage of assets held in savings & vaults</div>
          </div>
        </div>
      `;
    }
  }

  getPaydayPlan(mode = 'paycheck', now = new Date()) {
    if (typeof MoneyPlan === 'undefined') return null;
    const M = MoneyPlan;
    const startDate = M.localDate(now);
    const dateAt = (offset) => M.addDays(startDate, offset);
    const searchEnd = dateAt(90);
    const events = M.buildEvents(this.state, { account: 'CHECKING', startDate, endDate: searchEnd });
    const paycheck = events.filter(event => event.cents > 0 && event.kind === 'income'
      && event.source === 'recurring' && event.isPaycheck)
      .sort((a, b) => a.date.localeCompare(b.date))[0] || null;
    const endDate = mode === 'paycheck' && paycheck ? paycheck.date : dateAt(6);
    // Assume debits clear before any income, including same-day pay. Never fund today's
    // discretionary spending from estimated deposits or unconfirmed pending credits.
    const debits = events.filter(event => event.date <= endDate && event.cents < 0);
    const totals = { pendingCents: 0, billsCents: 0, transferCents: 0 };
    debits.forEach(event => {
      const key = event.source === 'pending' || event.certainty === 'pending' ? 'pendingCents'
        : event.kind === 'transfer' ? 'transferCents' : 'billsCents';
      totals[key] -= event.cents;
    });
    const openingCents = M.toCents(this.getBalances('CHECKING').ledger);
    if (!Number.isSafeInteger(openingCents)) return null;
    const lastPosted = this.getOrderedLedger('CHECKING').filter(row => moneyDate(row.date)).at(-1);
    const bufferCents = Number.isSafeInteger(this.state.planningBufferCents) && this.state.planningBufferCents >= 0
      ? this.state.planningBufferCents : 10000;
    const { lowCents } = M.simulate({ startDate, endDate, openingCents, bufferCents, events: debits, scenarioEvents: [] });
    return { ...totals, openingCents, bufferCents, paycheck, endDate, startDate,
      lastPostedDate: lastPosted?.date ?? null,
      lastImportDate: Number.isFinite(Date.parse(this.state.lastImportDate)) ? this.state.lastImportDate : null,
      hasStartingBalance: !!lastPosted || openingCents !== 0 || !!this.state.accounts?.CHECKING?.baselineSet,
      roomCents: lowCents - bufferCents };
  }

  renderPaydayPlan({ keepBuffer = false } = {}) {
    const el = document.getElementById('dashHero');
    if (!el) return;
    const plan = this.getPaydayPlan(this.safeToSpendMode);
    if (!plan) {
      el.innerHTML = '<p class="card">Payday Plan is unavailable. Reload to try again.</p>';
      return;
    }
    const money = (cents) => new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format((cents || 0) / 100);
    const date = (iso) => new Date(iso.includes('T') ? iso : iso + 'T12:00:00')
      .toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
    const tillPay = this.safeToSpendMode === 'paycheck' && plan.paycheck;
    const showDetails = !!el.querySelector('#paydayDetails')?.open;
    const heading = tillPay ? 'Before the next expected paycheck' : 'Over the next 7 calendar days';
    const tone = plan.roomCents < 0 ? 'shortfall' : 'available';
    el.innerHTML = `
      <section class="card payday-plan" aria-labelledby="paydayTitle">
        <header class="payday-plan-head">
          <div><h2 id="paydayTitle">Payday Plan</h2><p>Checking only · Through ${date(plan.endDate)}</p></div>
          <div><label for="paydayMode">Plan through</label>
            <select id="paydayMode" data-ui-change="h2">
              <option value="paycheck" ${this.safeToSpendMode === 'paycheck' ? 'selected' : ''}>Next expected paycheck</option>
              <option value="7days" ${this.safeToSpendMode === '7days' ? 'selected' : ''}>Next 7 days</option>
            </select>
          </div>
        </header>
        <p class="payday-plan-label">${heading}</p>
        <div class="payday-plan-result" role="status">
          ${plan.hasStartingBalance ? `<strong class="mono payday-${tone}">${money(Math.abs(plan.roomCents))}</strong>
            <span>${plan.roomCents < 0 ? 'short of your buffer' : 'room to spend after your buffer'}</span>`
            : '<strong>Starting balance needed</strong><span>Import your Checking CSV or set a starting balance in Checking.</span>'}
        </div>
        <p>${plan.paycheck
          ? `Next expected paycheck: <strong>${date(plan.paycheck.date)} · ${money(plan.paycheck.cents)}</strong>. ${plan.paycheck.paycheckScheduledDate ? 'Adjusted estimate.' : 'Estimated, not guaranteed.'}
            ${this.canEditPaycheck(this.state.transactions.find(t => t.id === plan.paycheck.id)) ? `
              <button class="btn btn-sm paycheck-edit-button" data-action="openPaycheckEdit" data-tx-id="${this.escapeHtml(plan.paycheck.id)}">Edit paycheck</button>` : ''}`
          : 'No Checking paycheck is scheduled in the next 90 days.' + (this.safeToSpendMode === 'paycheck' ? ' Showing 7 days instead.' : '')}</p>
        <form class="payday-buffer" data-payday-buffer>
          <label for="paydayBuffer">Keep this amount in Checking</label>
          <div><input id="paydayBuffer" type="number" min="0" max="999999999" step="0.01" required inputmode="decimal"
            aria-describedby="paydayBufferHelp" value="${(plan.bufferCents / 100).toFixed(2)}">
            <button class="btn btn-sm" type="submit">Save buffer</button>
          </div>
          <small id="paydayBufferHelp">Your buffer is saved for this profile.</small>
        </form>
        <details id="paydayDetails" ${showDetails ? 'open' : ''}>
          <summary>How it’s calculated</summary>
          <dl>
            <div><dt>${plan.lastPostedDate ? 'Last posted Checking balance · ' + date(plan.lastPostedDate) : 'Checking starting balance'}</dt>
              <dd>${plan.hasStartingBalance ? money(plan.openingCents) : 'Not set'}</dd></div>
            <div><dt>Pending Checking charges</dt><dd>${money(-plan.pendingCents)}</dd></div>
            <div><dt>Scheduled Checking bills</dt><dd>${money(-plan.billsCents)}</dd></div>
            <div><dt>Scheduled transfers out of Checking</dt><dd>${money(-plan.transferCents)}</dd></div>
            <div><dt>Your buffer</dt><dd>${money(-plan.bufferCents)}</dd></div>
          </dl>
          <p>Last CSV import (any account): ${plan.lastImportDate ? date(plan.lastImportDate) : 'Not recorded'}. This is a ledger estimate, not a live bank balance. Bills on payday count before the check; future deposits aren’t counted as spending money.</p>
        </details>
        <button class="btn btn-sm" data-action="switchTab" data-tab="calendar">View bills in Calendar</button>
      </section>`;
    if (keepBuffer) el.querySelector('#paydayBuffer').focus();
  }

  savePaydayBuffer(form) {
    const input = form.querySelector('#paydayBuffer');
    if (!input || !input.checkValidity()) return;
    const cents = Math.round(Number(input.value) * 100);
    if (!Number.isSafeInteger(cents) || cents < 0 || cents > 99999999900) return;
    const prior = this.state.planningBufferCents;
    this.state.planningBufferCents = cents;
    if (!this._flushState()) {
      this.state.planningBufferCents = prior;
      return;
    }
    this.renderPaydayPlan({ keepBuffer: true });
    this.showToast('Checking buffer saved');
  }

  updateSafeToSpendMode(val) {
    this.safeToSpendMode = val === '7days' ? '7days' : 'paycheck';
    this.renderPaydayPlan();
    document.getElementById('paydayMode')?.focus();
  }

  getOrderedLedger(accountKey) {
    return moneyOrderLedger(this.state.transactions.filter(t=>t.account===accountKey&&t.status!=='estimated'&&!t.deletedAt));
  }

  getBalances(accountKey) {
    const posted = this.getOrderedLedger(accountKey);
    const last = posted.at(-1);
    const baseline = Number(this.state.accounts[accountKey]?.verifiedBalance) || 0;
    const ending = last ? (moneyNumber(last.balance) ? Number(last.balance) : baseline + posted.reduce((sum,t)=>sum+(Number(t.amount)||0),0)) : baseline;
    const pendingSum = this.state.pendingItems
      .filter(p => p.account === accountKey && p.status === 'pending')
      .reduce((s, p) => s + (parseFloat(p.amount) || 0), 0);
    const vaultTotal = (this.state.vaults || []).reduce((s, v) => s + (parseFloat(v.balance) || 0), 0);
    return { ledger: ending, pending: pendingSum, available: (Math.round(ending*100)+Math.round(pendingSum*100))/100, vaults: vaultTotal };
  }

  getFilteredTransactions(accountKey) {
    return this.state.transactions.filter(t => t.account === accountKey && t.status !== 'estimated' && !t.deletedAt);
  }

  getRecurringGroups(categoryFilter) {
    const groups = new Map();
    (this.state.transactions || []).forEach(t => {
      if (t.status !== 'estimated' || !t.groupId) return;
      if (categoryFilter && !categoryFilter.includes(t.category)) return;
      if (!groups.has(t.groupId)) {
        const cfg = t.ruleConfig || { interval: 1, freq: 'weeks' };
        const int = Math.max(1, cfg.interval || 1);
        const amount = this.getRecurringDefaultAmount(t);
        const abs = Math.abs(amount);
        let monthly = 0;
        if (cfg.freq === 'days') monthly = (abs / int) * (365 / 12);
        else if (cfg.freq === 'weeks') monthly = (abs / int) * (52 / 12);
        else if (cfg.freq === 'months') monthly = abs / int;
        else if (cfg.freq === 'years') monthly = abs / (12 * int);
        groups.set(t.groupId, {
          groupId: t.groupId,
          description: t.description,
          category: t.category,
          amount,
          monthly: amount >= 0 ? monthly : -monthly,
          ruleConfig: cfg,
          count: 0
        });
      }
      groups.get(t.groupId).count++;
    });
    return Array.from(groups.values());
  }

  getRecurringGroupInfo(groupId) {
    if (!groupId) return null;
    return this.getRecurringGroups(null).find(g => g.groupId === groupId) || null;
  }

  computeScenarioImpact(scenario) {
    if (!scenario || !scenario.active) return 0;
    const type = scenario.type || 'custom';

    if (type === 'custom' || type === 'recurring') {
      const raw = parseFloat(scenario.amount) || 0;
      const abs = Math.abs(raw);
      const sign = raw >= 0 ? 1 : -1;
      const f = scenario.frequency;

      if (!f) return raw; // Legacy scenario — already stored as monthly

      const int = Math.max(1, f.interval || 1);
      let monthly = 0;
      if (f.freq === 'days') monthly = (abs / int) * (365 / 12);
      else if (f.freq === 'weeks') monthly = (abs / int) * (52 / 12);
      else if (f.freq === 'months') monthly = abs / int;
      else if (f.freq === 'years') monthly = abs / (12 * int);
      else monthly = abs;

      return sign * monthly;
    }

    if (type === 'paycheck' || type === 'bill') {
      const info = this.getRecurringGroupInfo(scenario.groupId);
      if (!info) return 0;
      const cfg = info.ruleConfig || { interval: 1, freq: 'weeks' };
      const int = Math.max(1, cfg.interval || 1);
      const absNew = Math.abs(parseFloat(scenario.amount) || 0);
      let monthlyNew = 0;
      if (cfg.freq === 'days') monthlyNew = (absNew / int) * (365 / 12);
      else if (cfg.freq === 'weeks') monthlyNew = (absNew / int) * (52 / 12);
      else if (cfg.freq === 'months') monthlyNew = absNew / int;
      else if (cfg.freq === 'years') monthlyNew = absNew / (12 * int);
      const monthlyOld = Math.abs(info.monthly);
      const delta = monthlyNew - monthlyOld;
      return type === 'paycheck' ? delta : -delta;
    }

    if (type === 'loan') {
      const loan = (this.state.loans || []).find(l => l.id === scenario.loanId);
      if (!loan) return 0;
      const ov = scenario.loanOverrides || {};
      const bal = parseFloat(ov.balance != null ? ov.balance : loan.balance) || 0;
      const rate = parseFloat(ov.rate != null ? ov.rate : loan.rate) || 0;
      const t = parseFloat(ov.term != null ? ov.term : (loan.term || loan.termYears)) || 30;
      const u = ov.termUnit != null ? ov.termUnit : (loan.termUnit || 'years');
      const totalMonths = u === 'years' ? t * 12 : t;
      return -this.calculatePI(bal, rate, totalMonths);
    }

    return 0;
  }

  updateRowCategory(id, newCat) {
    const tx = this.state.transactions.find(t => t.id === id);
    if (!tx || !CATEGORIES.includes(newCat)) return;
    tx.category = newCat;
    tx.flow = CATEGORY_FLOW_MAP[newCat];
    tx.locked = true;
    this.recalculateVaultBalances();
    this.saveState();
    this.renderCheckingView();
    this.showToast('Updated to ' + newCat);
  }

  toggleLock(id) {
    const tx = this.state.transactions.find(t => t.id === id);
    if (!tx) return;
    tx.locked = !tx.locked;
    this.saveState();

    // In locked-only view, unlocking a row should make it disappear
    if (this.showLockedOnly) {
      this.renderCheckingTable();
      return;
    }

    const row = document.querySelector(`tr[data-tx-row="${id}"]`);
    if (row) {
      const lc = row.querySelector('[data-toggle-lock]');
      if (lc) {
        lc.innerText = tx.locked ? 'Unlock auto-rules' : 'Lock from auto-rules';
        const indicator = row.querySelector('.checking-lock-indicator');
        if (indicator) indicator.hidden = !tx.locked;
        lc.title = tx.locked
          ? 'Unlock to allow auto-rules to update this row'
          : 'Lock to prevent auto-rules from overwriting your manual changes';
      }
    }
  }

  toggleRowSelect(id, checked) {
    if (checked) this.selectedRows.add(id); else this.selectedRows.delete(id);
    this.updateBulkBar();
  }

  selectAllRows(accountKey, checked) {
    const tb = document.getElementById('checkingTableBody');
    if (!tb) return;
    tb.querySelectorAll('[data-row-checkbox]').forEach(cb => {
      cb.checked = checked;
      if (checked) this.selectedRows.add(cb.dataset.rowCheckbox);
      else this.selectedRows.delete(cb.dataset.rowCheckbox);
    });
    this.updateBulkBar();
  }

  /* ============================================================
   BULK SELECTION + LOCK ACTIONS
   ============================================================ */

  updateBulkBar() {
    const bar = document.getElementById('bulkBar');
    if (!bar) return;
    const n = this.selectedRows.size;
    const countEl = document.getElementById('bulkBarCount');
    if (countEl) countEl.textContent = `${n} selected`;
    bar.classList.toggle('active', n > 0);
  }

  toggleLockedFilter() {
    this.showLockedOnly = !this.showLockedOnly;
    this.selectedRows.clear(); // selection resets when the visible set changes
    this.refreshCurrentView();
    this.showToast(this.showLockedOnly ? '🔒 Showing locked only' : 'Showing all transactions');
  }

  bulkLockSelected() {
    if (!this.selectedRows.size) return;
    let count = 0;
    this.selectedRows.forEach(id => {
      const tx = this.state.transactions.find(t => t.id === id);
      if (tx && !tx.locked) { tx.locked = true; count++; }
    });
    this.saveState();
    // Keep selection so user can chain (e.g. lock → set category)
    this.refreshCurrentView();
    this.showToast(`🔒 Locked ${count} transaction${count !== 1 ? 's' : ''}`);
  }

  bulkUnlockSelected() {
    if (!this.selectedRows.size) return;
    let count = 0;
    this.selectedRows.forEach(id => {
      const tx = this.state.transactions.find(t => t.id === id);
      if (tx && tx.locked) { tx.locked = false; count++; }
    });
    this.selectedRows.clear(); // Unlocked rows vanish in locked-only view
    this.saveState();
    this.refreshCurrentView();
    this.showToast(`🔓 Unlocked ${count} transaction${count !== 1 ? 's' : ''}`);
  }

  bulkToggleLockSelected() {
    if (!this.selectedRows.size) return;
    let locked = 0, unlocked = 0;
    this.selectedRows.forEach(id => {
      const tx = this.state.transactions.find(t => t.id === id);
      if (tx) {
        tx.locked = !tx.locked;
        if (tx.locked) locked++; else unlocked++;
      }
    });
    this.selectedRows.clear();
    this.saveState();
    this.refreshCurrentView();
    this.showToast(`Toggled — 🔒 ${locked} locked, 🔓 ${unlocked} unlocked`);
  }

  clearSelection() {
    this.selectedRows.clear();
    document.querySelectorAll('[data-row-checkbox]').forEach(cb => { cb.checked = false; });
    const header = document.getElementById('checkingHeaderSelect');
    if (header) header.checked = false;
    this.updateBulkBar();
  }

  sortTable(col) {
    if (this.sortState.col === col) this.sortState.asc = !this.sortState.asc;
    else { this.sortState.col = col; this.sortState.asc = true; }
    this.renderTabContent(this.currentTab);
  }

  toggleDensity() {
    this.compactDensity = !this.compactDensity;
    document.getElementById('checkingTableContainer')?.classList.toggle('compact-density', this.compactDensity);
  }

  setChartRange(range) {
    this.chartRanges.checking = range;
    document.querySelectorAll('[data-chart-range]').forEach(b => b.classList.remove('active-mode'));
    document.querySelector(`[data-chart-range="${range}"]`)?.classList.add('active-mode');
    this.renderCharts();
  }

  recalculateVaultBalances() {
    const vaults=this.state.vaults||[];
    const totals=new Map();
    for(const v of vaults){
      if(v.startingBalance===undefined) v.startingBalance=Number(v.balance)||0;
      totals.set(v,Math.round((Number(v.startingBalance)||0)*100));
    }
    for(const t of this.state.transactions){
      if(t.deletedAt)continue;
      const linked=moneyVaultTransferInfo(t,vaults);
      if(linked)totals.set(linked.vault,totals.get(linked.vault)+linked.cents);
    }
    for(const v of vaults)v.balance=Math.max(0,totals.get(v))/100;
  }

  recalculateVaultsAndSync() {
    this.recalculateBalances();
    this.saveState();
    this.refreshCurrentView();
    this.showToast('✓ Vaults synced with transaction history');
  }

  recalculateBalances() {
    this.recalculateVaultBalances();
    for(const account of ['CHECKING','SAVINGS']){
      let cents=Math.round((Number(this.state.accounts[account]?.verifiedBalance)||0)*100);
      for(const t of this.getOrderedLedger(account)){
        if(moneyHasBankBalance(t)){
          cents=Math.round(Number(t.balance)*100);
        }else{
          cents+=Math.round((Number(t.amount)||0)*100);
          t.balance=cents/100;
          t.balanceSource='calculated';
        }
      }
    }
    this.recalculateLoanBalances({ persist:false });
  }

  /* ============================================================
     RULE ENGINE (priority-aware + "does not contain")
     ============================================================ */

  _ruleMatches(rule, desc, nickname) {
    if (!rule || !rule.searchPattern) return false;
    const mt = rule.matchType || 'contains';
    const check = (text) => {
      if (!text) return false;
      const t = String(text).toLowerCase();
      const p = String(rule.searchPattern).toLowerCase();
      if (mt === 'exact') return t === p;
      if (mt === 'begins') return t.startsWith(p);
      if (mt === 'ends') return t.endsWith(p);
      return t.includes(p);
    };
    const matched = check(desc) || check(nickname);
    if (!matched) return false;

    // Exclusion — skip rule when either text contains the "does not contain" phrase
    if (rule.doesNotContain) {
      const ex = String(rule.doesNotContain).toLowerCase().trim();
      if (ex) {
        if ((desc || '').toLowerCase().includes(ex)) return false;
        if ((nickname || '').toLowerCase().includes(ex)) return false;
      }
    }
    return true;
  }

  _findMatchingRule(desc, nickname) {
    const rules = this.state.customRules || [];
    for (let i = 0; i < rules.length; i++) {
      if (this._ruleMatches(rules[i], desc, nickname)) return rules[i];
    }
    return null;
  }

  applyCustomRules() {
    if (!(this.state.customRules || []).length) return;
    this.state.transactions.forEach(t => {
      if (t.locked) return;
      if (t.deletedAt) return;
      if (!t.description) return;
      const rule = this._findMatchingRule(t.description, t.nickname);
      if (rule) {
        if (rule.nickname) t.nickname = rule.nickname;
        if (rule.category && Object.hasOwn(CATEGORY_FLOW_MAP, rule.category)) {
          t.category = rule.category;
          t.flow = CATEGORY_FLOW_MAP[rule.category];
        }
      }
    });
  }

  cleanSpotify() {
    this.state.transactions.forEach(t => {
      if (t.description && t.description.toUpperCase().startsWith('SPOTIFY')) t.description = 'Spotify';
    });
  }

  getMatchingNickname(desc) {
    if (!desc) return null;
    const rule = this._findMatchingRule(desc, null);
    return rule && rule.nickname ? rule.nickname : null;
  }

  renderCalendarView() {
    try {
      const title = document.getElementById('calendarMonthTitle');
      const grid = document.getElementById('calendarGrid');
      const mobile = document.getElementById('calendarMobileList');
      if (!title || !grid || !mobile) return;

      const year = this.calendarMonth.getFullYear();
      const month = this.calendarMonth.getMonth();
      const mn = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
      title.innerText = `${mn[month]} ${year}`;

      const firstDay = new Date(year, month, 1).getDay();
      const daysInMonth = new Date(year, month + 1, 0).getDate();
      const monthPrefix = `${year}-${String(month + 1).padStart(2, '0')}`;

      const dayMap = new Map();
      this.state.transactions.forEach(t => {
        if (t.deletedAt) return;
        if (t.date && t.date.startsWith(monthPrefix)) {
          if (!dayMap.has(t.date)) dayMap.set(t.date, []);
          dayMap.get(t.date).push(t);
        }
      });
      this.state.pendingItems.forEach(t => {
        if (t.date && t.date.startsWith(monthPrefix)) {
          if (!dayMap.has(t.date)) dayMap.set(t.date, []);
          dayMap.get(t.date).push(t);
        }
      });

      const classify = (t) => {
        const flow = t.flow || CATEGORY_FLOW_MAP[t.category] || '';
        if (flow === 'Internal Transfer' || t.category === 'Transfers') return 'transfer';
        const amt = parseFloat(t.amount) || 0;
        if (amt > 0) return 'income';
        if (amt < 0) return 'expense';
        return 'other';
      };

      const gridFrag = document.createDocumentFragment();
      const mobileFrag = document.createDocumentFragment();

      const localNow = new Date();
      const todayStr = [localNow.getFullYear(), String(localNow.getMonth() + 1).padStart(2, '0'), String(localNow.getDate()).padStart(2, '0')].join('-');
      const dateName = new Intl.DateTimeFormat('en-US', {weekday:'long', month:'long', day:'numeric', year:'numeric'});
      const adjacent = (date) => {
        const cell = document.createElement('div');
        cell.className = 'calendar-cell other-month';
        cell.setAttribute('aria-hidden','true');
        cell.textContent = date.getDate();
        gridFrag.appendChild(cell);
      };
      for (let i = 0; i < firstDay; i++) adjacent(new Date(year, month, 1-firstDay+i));

      let totalIncome = 0, totalExpense = 0, totalTransfer = 0, hasActivity = false;

      for (let d = 1; d <= daysInMonth; d++) {
        const dateStr = `${year}-${String(month + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
        const dayTxs = dayMap.get(dateStr) || [];

        let dIncome = 0, dExpense = 0, dTransfer = 0;
        dayTxs.forEach(t => {
          const amt = parseFloat(t.amount) || 0;
          const kind = classify(t);
          if (kind === 'income') dIncome += amt;
          else if (kind === 'expense') dExpense += Math.abs(amt);
          else if (kind === 'transfer') dTransfer += amt;
        });

        totalIncome += dIncome;
        totalExpense += dExpense;
        totalTransfer += dTransfer;

        const isToday = dateStr === todayStr;
        const cell = document.createElement('button');
        cell.type = 'button';
        cell.className = 'calendar-cell' + (isToday ? ' today' : '');
        cell.dataset.calendarDate = dateStr;
        if (isToday) cell.setAttribute('aria-current', 'date');
        cell.setAttribute('aria-label', dateName.format(new Date(year,month,d))+' · '+(dayTxs.length ? dayTxs.length+' transaction'+(dayTxs.length===1?'':'s') : 'No transactions'));
        cell.addEventListener('click', () => this.openDayDrawer(dateStr));

        const num = document.createElement('span');
        num.className = 'calendar-date-number';
        num.textContent = d;
        cell.appendChild(num);

        if (dayTxs.length > 0) {
          hasActivity = true;

          const marks = document.createElement('span');
          marks.className = 'calendar-cell-marks';
          marks.setAttribute('aria-hidden','true');
          const categories = new Set(dayTxs.map(classify));
          for (const kind of ['income','expense','transfer','other']) {
            if (!categories.has(kind)) continue;
            const mark = document.createElement('i');
            mark.className = 'calendar-symbol '+kind;
            marks.appendChild(mark);
          }
          cell.appendChild(marks);

          const info = document.createElement('span');
          info.className = 'calendar-cell-detail';
          info.setAttribute('aria-hidden','true');
          info.style.display = 'flex';
          info.style.flexDirection = 'column';
          info.style.gap = '1px';
          info.style.alignItems = 'flex-start';
          info.style.marginTop = '3px';

          const badge = document.createElement('span');
          badge.className = 'badge badge-vault';
          badge.style.fontSize = '0.55rem';
          badge.style.marginBottom = '2px';
          badge.innerText = `${dayTxs.length} item${dayTxs.length !== 1 ? 's' : ''}`;
          info.appendChild(badge);

          if (dIncome > 0) {
            const l = document.createElement('span');
            l.style.fontSize = '0.68rem';
            l.style.fontWeight = '600';
            l.style.fontFamily = 'var(--font-mono, monospace)';
            l.style.color = 'var(--accent-positive)';
            l.innerText = `+$${dIncome.toFixed(2)}`;
            info.appendChild(l);
          }
          if (dExpense > 0) {
            const l = document.createElement('span');
            l.style.fontSize = '0.68rem';
            l.style.fontWeight = '600';
            l.style.fontFamily = 'var(--font-mono, monospace)';
            l.style.color = 'var(--accent-negative)';
            l.innerText = `-$${dExpense.toFixed(2)}`;
            info.appendChild(l);
          }
          if (Math.abs(dTransfer) >= 0.005) {
            const l = document.createElement('span');
            l.style.fontSize = '0.6rem';
            l.style.fontFamily = 'var(--font-mono, monospace)';
            l.style.color = 'var(--text-muted)';
            l.style.opacity = '0.75';
            const sign = dTransfer >= 0 ? '+' : '-';
            l.innerText = `↔ ${sign}$${Math.abs(dTransfer).toFixed(2)}`;
            info.appendChild(l);
          }

          cell.appendChild(info);
        }
        gridFrag.appendChild(cell);

        if (dayTxs.length > 0) {
          const mc = document.createElement('button');
          mc.type = 'button';
          mc.className = 'calendar-mobile-card has-activity';
          mc.addEventListener('click', () => this.openDayDrawer(dateStr));
          mc.innerHTML = `
          <span style="flex:1;display:block;">
            <span style="font-weight:700;display:block;">${mn[month]} ${d}, ${year}</span>
            <span style="display:block; font-size:0.75rem; color:var(--text-muted); margin-bottom:4px;">${dayTxs.length} transaction(s)</span>
            <span style="display:flex; flex-wrap:wrap; gap:8px; font-size:0.75rem; font-family:var(--font-mono, monospace);">
              ${dIncome > 0 ? `<span style="color:var(--accent-positive); font-weight:600;">+$${dIncome.toFixed(2)}</span>` : ''}
              ${dExpense > 0 ? `<span style="color:var(--accent-negative); font-weight:600;">-$${dExpense.toFixed(2)}</span>` : ''}
              ${Math.abs(dTransfer) >= 0.005 ? `<span style="color:var(--text-muted);">↔ ${dTransfer >= 0 ? '+' : '-'}$${Math.abs(dTransfer).toFixed(2)}</span>` : ''}
            </span>
          </span>`;
          mobileFrag.appendChild(mc);
        }
      }

      for (let d=1; (firstDay+daysInMonth+d-1)%7!==0; d++) adjacent(new Date(year,month+1,d));
      grid.innerHTML = ''; mobile.innerHTML = '';
      grid.appendChild(gridFrag);
      if (!hasActivity) {
        const noAct = document.createElement('div');
        noAct.style.cssText = 'color:var(--text-muted); text-align:center; padding:1rem;';
        noAct.innerText = 'No transactions this month.';
        mobileFrag.appendChild(noAct);
      }
      mobile.appendChild(mobileFrag);

      const summary = document.getElementById('calendarMonthSummary');
      if (summary) {
        const net = totalIncome - totalExpense;
        summary.innerHTML = `
        <div style="display:grid; grid-template-columns: repeat(auto-fit, minmax(140px, 1fr)); gap:0.75rem;">
          <div class="stat-card"><div class="stat-label">Income</div><div class="stat-value mono" style="color:var(--accent-positive); font-size:1.15rem;">$${totalIncome.toFixed(2)}</div></div>
          <div class="stat-card"><div class="stat-label">Expenses</div><div class="stat-value mono" style="color:var(--accent-negative); font-size:1.15rem;">$${totalExpense.toFixed(2)}</div></div>
          <div class="stat-card"><div class="stat-label">Transfers</div><div class="stat-value mono" style="color:var(--text-muted); font-size:1.15rem;">${totalTransfer >= 0 ? '+' : '-'}$${Math.abs(totalTransfer).toFixed(2)}</div></div>
          <div class="stat-card"><div class="stat-label">Net</div><div class="stat-value mono" style="color:${net >= 0 ? 'var(--accent-positive)' : 'var(--accent-negative)'}; font-size:1.15rem;">$${net.toFixed(2)}</div></div>
        </div>`;
      }
    } catch (e) { console.error("Calendar error:", e); }
  }

  renderCalendarChart() {
    const canvas = document.getElementById('calendarChart');
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    if (rect.width === 0 || rect.height === 0) return;

    const ctx = canvas.getContext('2d');
    const H = 260;
    canvas.width = rect.width * window.devicePixelRatio;
    canvas.height = H * window.devicePixelRatio;
    ctx.scale(window.devicePixelRatio, window.devicePixelRatio);
    ctx.clearRect(0, 0, rect.width, H);

    const year = this.calendarMonth.getFullYear();
    const month = this.calendarMonth.getMonth();
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const monthPrefix = `${year}-${String(month + 1).padStart(2, '0')}`;

    // FIXED: Removed 't.status !== estimated' so it includes recurring items
    const allTxs = [
      ...this.state.transactions.filter(t => !t.deletedAt && t.date && t.date.startsWith(monthPrefix)),
      ...this.state.pendingItems.filter(t => t.date && t.date.startsWith(monthPrefix))
    ];

    if (allTxs.length === 0) {
      ctx.fillStyle = '#8a8f9e';
      ctx.font = '13px Inter';
      ctx.textAlign = 'center';
      ctx.fillText('No transactions this month', rect.width / 2, H / 2);
      return;
    }

    const dailyNet = new Array(daysInMonth).fill(0);
    allTxs.forEach(t => {
      const flow = t.flow || CATEGORY_FLOW_MAP[t.category] || '';
      if (flow === 'Internal Transfer' || t.category === 'Transfers') return;
      const amt = parseFloat(t.amount) || 0;
      const day = parseInt(t.date.slice(8, 10), 10);
      if (day >= 1 && day <= daysInMonth) dailyNet[day - 1] += amt;
    });

    const cumulative = [];
    let running = 0;
    for (let d = 0; d < daysInMonth; d++) {
      running += dailyNet[d];
      cumulative.push(running);
    }

    const minV = Math.min(0, ...cumulative);
    const maxV = Math.max(0, ...cumulative);
    const span = (maxV - minV) || 10;
    const pad = span * 0.1;
    const yMin = minV - pad;
    const yMax = maxV + pad;

    const padL = 60, padR = 20, padT = 24, padB = 34;
    const chartW = rect.width - padL - padR;
    const chartH = H - padT - padB;
    const getX = i => padL + (i / Math.max(1, daysInMonth - 1)) * chartW;
    const getY = v => padT + (1 - (v - yMin) / (yMax - yMin)) * chartH;

    ctx.strokeStyle = 'rgba(255,255,255,0.06)';
    ctx.lineWidth = 1;
    ctx.fillStyle = '#5a5e6b';
    ctx.font = '10px JetBrains Mono';
    ctx.textAlign = 'right';
    for (let i = 0; i <= 4; i++) {
      const y = padT + (chartH / 4) * i;
      ctx.beginPath();
      ctx.moveTo(padL, y);
      ctx.lineTo(rect.width - padR, y);
      ctx.stroke();
      const val = yMax - ((yMax - yMin) / 4) * i;
      ctx.fillText(this.fmt(val), padL - 6, y + 3);
    }

    if (yMin <= 0 && yMax >= 0) {
      const zeroY = getY(0);
      ctx.strokeStyle = 'rgba(255,255,255,0.2)';
      ctx.setLineDash([4, 4]);
      ctx.beginPath();
      ctx.moveTo(padL, zeroY);
      ctx.lineTo(rect.width - padR, zeroY);
      ctx.stroke();
      ctx.setLineDash([]);
    }

    ctx.beginPath();
    cumulative.forEach((v, i) => {
      const x = getX(i);
      const y = getY(v);
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    });
    ctx.lineTo(getX(daysInMonth - 1), padT + chartH);
    ctx.lineTo(getX(0), padT + chartH);
    ctx.closePath();
    const grad = ctx.createLinearGradient(0, padT, 0, padT + chartH);
    grad.addColorStop(0, 'rgba(0,229,255,0.28)');
    grad.addColorStop(1, 'rgba(0,229,255,0)');
    ctx.fillStyle = grad;
    ctx.fill();

    ctx.beginPath();
    ctx.strokeStyle = '#00e5ff';
    ctx.lineWidth = 2.5;
    cumulative.forEach((v, i) => {
      const x = getX(i);
      const y = getY(v);
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    });
    ctx.stroke();

    const lastX = getX(daysInMonth - 1);
    const lastY = getY(cumulative[daysInMonth - 1]);
    ctx.beginPath();
    ctx.fillStyle = '#00e5ff';
    ctx.arc(lastX, lastY, 3.5, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#5a5e6b';
    ctx.font = '10px JetBrains Mono';
    ctx.textAlign = 'center';
    const maxLabels = Math.floor(chartW / 40);
    const step = Math.max(1, Math.ceil(daysInMonth / maxLabels));
    for (let d = 1; d <= daysInMonth; d += step) {
      ctx.fillText(d, getX(d - 1), H - padB + 16);
    }
    if ((daysInMonth - 1) % step !== 0) {
      ctx.fillText(daysInMonth, getX(daysInMonth - 1), H - padB + 16);
    }
  }

  changeMonth(btn) {
    const offset = parseInt(btn.dataset.offset) || 0;
    this.calendarMonth = new Date(this.calendarMonth.getFullYear(), this.calendarMonth.getMonth() + offset, 1);
    this.renderCalendarView();
    this.renderCalendarChart();
  }

  openDayDrawer(dateStr) {
    this.currentDrawerDate = dateStr;
    let drawer = document.getElementById('dayDrawer');
    if (!drawer) {
      drawer = document.createElement('div');
      drawer.id = 'dayDrawer';
      drawer.className = 'drawer';
      document.body.appendChild(drawer);
    }
    const dayTxs = this.state.transactions.filter(t => t.date === dateStr && !t.deletedAt)
      .concat(this.state.pendingItems.filter(t => t.date === dateStr));

    const classify = (t) => {
      const flow = t.flow || CATEGORY_FLOW_MAP[t.category] || '';
      if (flow === 'Internal Transfer' || t.category === 'Transfers') return 'transfer';
      const amt = parseFloat(t.amount) || 0;
      if (amt > 0) return 'income';
      if (amt < 0) return 'expense';
      return 'other';
    };

    const income = dayTxs.filter(t => classify(t) === 'income');
    const expenses = dayTxs.filter(t => classify(t) === 'expense');
    const transfers = dayTxs.filter(t => classify(t) === 'transfer');
    const other = dayTxs.filter(t => classify(t) === 'other');

    const renderGroup = (label, txs, color) => {
      if (!txs.length) return '';
      const total = txs.reduce((s, t) => s + (parseFloat(t.amount) || 0), 0);
      return `
      <div style="margin-bottom:1.1rem;">
        <div style="display:flex; justify-content:space-between; align-items:center; padding:6px 0; border-bottom:1px solid var(--border-subtle); margin-bottom:0.5rem;">
          <span class="stat-label" style="font-size:0.68rem; color:${color};">${label} · ${txs.length}</span>
          <span class="mono" style="font-size:0.85rem; font-weight:600; color:${color};">${total >= 0 ? '+' : ''}$${total.toFixed(2)}</span>
        </div>
        ${txs.map(t => `
          <div style="background:var(--bg-base); padding:0.7rem 0.85rem; border-radius:var(--radius-sm); border:1px solid var(--border-subtle); margin-bottom:0.5rem;">
            <div style="font-weight:700; font-size:0.9rem;">${this.escapeHtml(t.nickname || t.description)}</div>
            <div style="font-size:0.7rem; color:var(--text-dim); margin-bottom:0.35rem;">${this.escapeHtml(t.description)}${t.paycheckScheduledDate ? ' · Adjusted estimate' : ''}</div>
                        <div style="display:flex; justify-content:space-between; align-items:center;">
              <div style="display:flex; gap:8px; align-items:center;">
                <span class="mono" style="font-weight:700; color:${t.amount < 0 ? 'var(--accent-negative)' : 'var(--accent-positive)'}">$${(parseFloat(t.amount) || 0).toFixed(2)}</span>
                
                ${this.canMarkBillAsPaid(t) ? `
                  <button class="btn btn-sm" data-ui-click="h16" data-ui-value="${this.escapeHtml(t.id)}" title="Mark as Paid">Mark as Paid</button>
                ` : this.canEditPaycheck(t) ? `
                  <button class="btn btn-sm paycheck-edit-button" data-action="openPaycheckEdit" data-tx-id="${this.escapeHtml(t.id)}">Edit paycheck</button>
                ` : String(t.status).toLowerCase() === 'posted' ? `
                  <button class="btn btn-sm" data-action="makeTransactionRecurring" data-tx-id="${this.escapeHtml(t.id)}" title="Set up a recurring transaction">Make recurring</button>
                ` : ''}

              </div>
              <span class="badge badge-posted">${this.escapeHtml(t.category || '—')}</span>
            </div>
          </div>`).join('')}
      </div>`;
    };

    const dIncome = income.reduce((s, t) => s + (parseFloat(t.amount) || 0), 0);
    const dExpense = expenses.reduce((s, t) => s + Math.abs(parseFloat(t.amount) || 0), 0);
    const dTransfer = transfers.reduce((s, t) => s + (parseFloat(t.amount) || 0), 0);

    drawer.innerHTML = `
    <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:1rem;">
      <h3 style="font-size:1.1rem; font-weight:700;">Details for ${dateStr}</h3>
      <button class="btn btn-sm" data-action="closeDrawer">Close</button>
    </div>
    <div style="display:grid; grid-template-columns: repeat(3, 1fr); gap:0.5rem; margin-bottom:1rem;">
      <div style="background:var(--bg-base); border:1px solid var(--border-subtle); border-radius:var(--radius-sm); padding:0.5rem;">
        <div class="stat-label" style="font-size:0.58rem;">Income</div>
        <div class="mono" style="font-size:0.85rem; font-weight:700; color:var(--accent-positive);">+$${dIncome.toFixed(2)}</div>
      </div>
      <div style="background:var(--bg-base); border:1px solid var(--border-subtle); border-radius:var(--radius-sm); padding:0.5rem;">
        <div class="stat-label" style="font-size:0.58rem;">Expenses</div>
        <div class="mono" style="font-size:0.85rem; font-weight:700; color:var(--accent-negative);">-$${dExpense.toFixed(2)}</div>
      </div>
      <div style="background:var(--bg-base); border:1px solid var(--border-subtle); border-radius:var(--radius-sm); padding:0.5rem;">
        <div class="stat-label" style="font-size:0.58rem;">Transfers</div>
        <div class="mono" style="font-size:0.85rem; font-weight:700; color:var(--text-muted);">${dTransfer >= 0 ? '+' : '-'}$${Math.abs(dTransfer).toFixed(2)}</div>
      </div>
    </div>
    ${dayTxs.length === 0 ? '<div style="color:var(--text-muted);">No transactions.</div>' :
        renderGroup('Income', income, 'var(--accent-positive)') +
        renderGroup('Expenses', expenses, 'var(--accent-negative)') +
        renderGroup('Transfers', transfers, 'var(--text-muted)') +
        renderGroup('Other', other, 'var(--text-muted)')}
  `;
    drawer.classList.add('active');
  }

  canEditPaycheck(t) {
    return t?.status === 'estimated' && !t.isTemplate && !t.deletedAt && t.groupId
      && moneyDate(t.ruleConfig?.startDate) && moneyDate(t.date) && t.date >= MoneyPlan.localDate(new Date())
      && this.getRecurringDefaultAmount(t) > 0 && Number(t.amount) > 0
      && !t.vaultId && t.category !== 'Transfers' && t.flow !== 'Internal Transfer'
      && (t.category === 'Income' || t.flow === 'Income')
      && !/refund|interest|reimburse/i.test(String(t.description || ''));
  }

  refreshAdjustedPaychecks() {
    const templates = this.collapseRecurringForStorage().filter(t => t.isTemplate
      && Object.keys(t.ruleConfig?.paycheckOverrides || {}).length);
    if (!templates.length) return;
    const groups = new Set(templates.map(t => t.groupId));
    this.state.transactions = this.state.transactions.filter(t => t.status !== 'estimated' || !groups.has(t.groupId)).concat(templates);
    this.expandRecurringTemplates();
  }

  openPaycheckEdit(btn) {
    const tx = this.state.transactions.find(t => t.id === btn.dataset.txId && this.canEditPaycheck(t));
    if (!tx) return;
    const scheduled = tx.paycheckScheduledDate || tx.date;
    const today = MoneyPlan.localDate(new Date());
    this.openModal(`
      <div class="modal-overlay active">
        <div class="modal" role="dialog" aria-modal="true" aria-labelledby="editPaycheckTitle" style="max-width:420px">
          <h2 id="editPaycheckTitle">Edit this paycheck</h2>
          <p class="paycheck-edit-help"><strong>${this.escapeHtml(tx.nickname || tx.description)}</strong> · Scheduled ${scheduled}</p>
          <p class="paycheck-edit-help">Enter the deposit date and take-home pay shown in Paycom. Only this paycheck changes.</p>
          <form id="editPaycheckForm" class="paycheck-edit-form" data-tx-id="${this.escapeHtml(tx.id)}">
            <label for="paycheckDepositDate">Expected deposit date</label>
            <input id="paycheckDepositDate" type="date" min="${today}" value="${tx.date}" required>
            <label for="paycheckNetAmount">Take-home pay ($)</label>
            <input id="paycheckNetAmount" type="number" min="0.01" max="999999999" step="0.01" inputmode="decimal" value="${Number(tx.amount).toFixed(2)}" required>
            <p id="paycheckEditError" role="alert" hidden></p>
            <div class="paycheck-edit-actions">
              ${tx.paycheckScheduledDate ? '<button type="button" class="btn" data-action="resetPaycheckEdit">Reset to scheduled</button>' : ''}
              <button type="button" class="btn" data-action="closeModal">Cancel</button>
              <button class="btn btn-primary" type="submit">Save this paycheck</button>
            </div>
          </form>
        </div>
      </div>`);
    const dialog = document.getElementById('editPaycheckForm').closest('[role="dialog"]');
    dialog.addEventListener('keydown', e => {
      if (e.key === 'Escape') {
        e.preventDefault();
        this.closeModal();
        btn.focus();
      } else if (e.key === 'Tab') {
        const controls = dialog.querySelectorAll('input,button');
        if (e.shiftKey && document.activeElement === controls[0]) { e.preventDefault(); controls[controls.length - 1].focus(); }
        else if (!e.shiftKey && document.activeElement === controls[controls.length - 1]) { e.preventDefault(); controls[0].focus(); }
      }
    });
    dialog.querySelector('[data-action="closeModal"]').addEventListener('click', () => btn.focus());
    document.getElementById('paycheckDepositDate').focus();
  }

  resetPaycheckEdit(btn) {
    this.savePaycheckEdit(btn.closest('form'), true);
  }

  savePaycheckEdit(form, reset = false) {
    if (!form || (!reset && !form.reportValidity())) return;
    const tx = this.state.transactions.find(t => t.id === form.dataset.txId && this.canEditPaycheck(t));
    if (!tx) return;
    const scheduled = tx.paycheckScheduledDate || tx.date;
    const date = reset ? scheduled : form.querySelector('#paycheckDepositDate').value;
    const amount = reset ? null : Number(form.querySelector('#paycheckNetAmount').value);
    if (!moneyDate(date) || (!reset && (!Number.isFinite(amount) || amount <= 0 || date < MoneyPlan.localDate(new Date())))) return;
    const prior = this.state.transactions;
    // Copy before changing anything so a storage failure leaves estimates unchanged.
    const cfg = { ...tx.ruleConfig, paycheckOverrides: { ...tx.ruleConfig?.paycheckOverrides } };
    if (reset) delete cfg.paycheckOverrides[scheduled];
    else cfg.paycheckOverrides[scheduled] = { date, amount };
    const template = this.collapseRecurringForStorage().find(t => t.isTemplate && t.groupId === tx.groupId);
    this.state.transactions = prior.filter(t => t.status !== 'estimated' || t.groupId !== tx.groupId)
      .concat({ ...template, ruleConfig: cfg });
    this.expandRecurringTemplates();
    if (!this._flushState()) {
      this.state.transactions = prior;
      const error = form.querySelector('#paycheckEditError');
      error.textContent = 'Could not save. Your paycheck was not changed.';
      error.hidden = false;
      return;
    }
    this.closeModal();
    if (this.currentTab === 'calendar') {
      this.currentDrawerDate = date;
      this.calendarMonth = new Date(date + 'T12:00:00');
    }
    this.refreshCurrentView();
    const returnFocus = this.currentTab === 'calendar' ? '#dayDrawer [data-action="closeDrawer"]' : '#dashHero #paydayMode';
    document.querySelector(returnFocus)?.focus();
    this.showToast(reset ? 'Paycheck reset to its schedule' : 'This paycheck updated. Regular schedule unchanged.');
  }

  makeTransactionRecurring(btn) {
    const txId = btn.dataset.txId;
    const tx = this.state.transactions.find(t => t.id === txId);
    if (!tx) return;

    // Preserve category
    let cat = tx.category;
    if (!cat) {
      cat = tx.amount >= 0 ? 'Income' : 'Miscellaneous';
    }

    this.closeDrawer();

    this._showRecurringForm({
      groupId: null,
      description: tx.description,
      account: tx.account || 'CHECKING',
      category: cat,
      amount: tx.amount, // Use the exact amount
      startDate: tx.date,
      interval: 1,
      freq: 'months',
      endType: 'forever',
      count: 12,
      reminderDays: 3
    }, true);
  }

  closeDrawer() {
    this.currentDrawerDate = null;
    document.getElementById('dayDrawer')?.classList.remove('active');
  }

  renderDebtsView() {
    const loans = this.state.loans || [];
    const cards = this.state.creditCards || [];
    const total = loans.reduce((s, l) => s + (parseFloat(l.balance) || 0), 0)
      + cards.reduce((sum, c) => sum + MoneyCards.balance(c), 0);
    const stats = document.getElementById('debtStats');
    if (stats) stats.innerHTML = `
      <div class="stat-card"><div class="stat-label">Total Outstanding Debt</div>
        <div class="stat-value mono" style="color:var(--accent-negative)">$${total.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</div>
        <div class="stat-subtext">${loans.length} loan(s) · ${cards.length} credit card(s)</div></div>`;

    const list = document.getElementById('loanList');
    if (list) {
      if (!loans.length) {
        list.innerHTML = cards.length ? '' : '<p class="mt-card-note">No debts yet. Add a loan or credit card to get started.</p>';
      } else {
        list.innerHTML = loans.map(l => {
          const bal = parseFloat(l.balance) || 0;
          const rate = parseFloat(l.rate) || 0;
          const term = parseFloat(l.term || l.termYears) || 30;
          const unit = l.termUnit || 'years';
          const termLabel = unit === 'years' ? `${term} yr` : `${term} mo`;
          const totalPmt = parseFloat(l.minPayment) || 0;
          const escrow = parseFloat(l.escrow) || 0;
          const pi = Math.max(0, totalPmt - escrow);

          const totalMonths = this.getLoanMonths(l);
          const autoPI = this.calculatePI(bal, rate, totalMonths);
          const piDisplay = pi > 0 ? pi : autoPI;
          const fee = this.getLoanPaymentFee(l);
          const cashOut = (totalPmt || piDisplay + escrow) + fee;

          const filterDisplay = Array.isArray(l.paymentFilter) ? l.paymentFilter.join(', ') : (l.paymentFilter || '—');

          return `
            <div style="padding:1rem 0; border-bottom:1px solid var(--border-subtle);">
              <div style="display:flex; justify-content:space-between; align-items:flex-start; gap:0.5rem; margin-bottom:0.75rem;">
                <div style="min-width:0;">
                  <div style="font-weight:700; font-size:1rem;">${this.escapeHtml(l.name)}</div>
                  <div style="font-size:0.75rem; color:var(--text-muted); margin-top:2px;">
                    ${rate}% APR · ${termLabel} · Filter: ${this.escapeHtml(filterDisplay)}
                  </div>
                </div>
                <div style="display:flex; align-items:center; gap:0.5rem; flex-shrink:0;">
                  <span class="mono" style="font-weight:700; font-size:1.05rem; color:var(--accent-negative);">
                    $${bal.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                  </span>
                  <button class="btn btn-sm" data-action="openEditLoanModal" data-loan-id="${this.escapeHtml(l.id)}">⚙️</button>
                </div>
              </div>
              <div style="background:var(--bg-base); border:1px solid var(--border-subtle); border-radius:var(--radius-sm); padding:0.6rem 0.75rem; font-size:0.8rem;">
                <div style="display:flex; justify-content:space-between; margin-bottom:0.35rem;">
                  <span style="color:var(--text-muted); font-size:0.75rem; letter-spacing:0.04em; text-transform:uppercase;">Monthly Payment</span>
                  <span class="mono" style="font-weight:700; font-size:0.9rem;">${moneyUSD.format(cashOut)}</span>
                </div>
                <div style="display:flex; justify-content:space-between; padding-left:0.75rem; font-size:0.75rem; margin-bottom:0.2rem;">
                  <span style="color:var(--text-dim);">├─ Principal &amp; Interest</span>
                  <span class="mono" style="color:var(--accent-primary); font-weight:600;">$${piDisplay.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
                </div>
                <div style="display:flex; justify-content:space-between; padding-left:0.75rem; font-size:0.75rem;">
                  <span style="color:var(--text-dim);">${fee > 0 ? '├─' : '└─'} Escrow (taxes + insurance)</span>
                  <span class="mono" style="color:var(--text-muted);">$${escrow.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
                </div>
                ${fee > 0 ? `<div style="display:flex; justify-content:space-between; padding-left:0.75rem; font-size:0.75rem;">
                  <span style="color:var(--text-muted);">└─ Payment fee</span><span class="mono">${moneyUSD.format(fee)}</span>
                </div>` : ''}
              </div>
            </div>`;
        }).join('');
      }
    }

    this.renderCreditCards(cards);
    const simControls = document.getElementById('loanSimControls');
    if (simControls) {
      if (loans.length > 0) {
        simControls.innerHTML = this.buildSimControlsHTML(loans);
        this.onSimLoanChange();
      } else {
        simControls.innerHTML = cards.length ? '<p class="mt-card-note">This simulator is for fixed-term loans. Credit cards have their own estimate under Your Debts.</p>' : '';
      }
    }
  }

  creditCardDate(date) {
    return MoneyCards.validDate(date)
      ? new Intl.DateTimeFormat('en-US', {month:'short', day:'numeric', year:'numeric', timeZone:'UTC'}).format(new Date(date + 'T00:00:00Z'))
      : 'Not set';
  }

  creditCardEstimateHTML(card, today) {
    const p = MoneyCards.estimate(card, today);
    const dollars = n => moneyUSD.format(n / 100);
    const cautions = {
      expired:'The promo deadline shown here has arrived. Check the latest statement for any interest charged.',
      update_dates:'Update the statement date and next due date to refresh this estimate.',
      no_slots:'No scheduled payment falls before the promo expires. A separate earlier payment may be needed.',
      under_minimum:'This plan is below the statement minimum. Increase the planned payment.',
      no_share:'Enter how much of each payment you expect to reach the promo to see a payoff estimate.',
      invalid_share:'The amount going to the promo cannot exceed the whole payment.',
      no_payment:'Enter a planned monthly payment to see an estimate.',
      interest_only:'The planned payment doesn’t reduce the regular balance at this interest rate.',
      promo_shortfall:'At this pace, about '+dollars(p.promoLeft)+' of the promo balance would remain at expiration. Deferred interest could be charged.',
      range:'No full payoff within this estimate’s range. Check the payment amount and interest rate.'
    };
    const urgent = ['expired','no_slots','under_minimum','promo_shortfall','interest_only'].includes(p.reason);
    return `
      ${p.target !== null ? `<p class="mt-card-note"><strong>${dollars(p.target)} per payment needs to reach the promo</strong> across ${p.slots} payment${p.slots === 1 ? '' : 's'} before expiration. This is not the total card payment.</p>` : ''}
      ${p.promoPayoff ? `<p class="mt-card-note">Estimated promo payoff: <strong>${this.creditCardDate(p.promoPayoff)}</strong></p>` : ''}
      ${p.payoff ? `<p class="mt-card-note">Estimated full payoff: <strong>${this.creditCardDate(p.payoff)}</strong></p>` : ''}
      ${cautions[p.reason] ? `<p class="mt-card-note ${urgent?'mt-credit-alert':''}">${cautions[p.reason]}</p>` : ''}
    `;
  }

  renderCreditCards(cards) {
    const list = document.getElementById('creditCardList');
    if (!list) return;
    const today = MoneyPlan.localDate(new Date());
    list.innerHTML = cards.map(c => `
      <article class="mt-credit-entry">
        <div class="mt-credit-heading">
          <h4>${this.escapeHtml(c.name)}</h4>
          <div class="mt-card-actions">
            <strong class="mono">${moneyUSD.format(MoneyCards.balance(c))}</strong>
            <button class="btn btn-sm" data-action="openCreditCardEditor" data-card-id="${this.escapeHtml(c.id)}" aria-label="Edit ${this.escapeHtml(c.name)}">Edit</button>
          </div>
        </div>
        <p class="mt-card-note">Credit card · Statement as of ${this.creditCardDate(c.asOf)}</p>
        <dl class="mt-credit-facts">
          <dt>Regular balance · ${Number(c.apr) || 0}% APR</dt><dd class="mono">${moneyUSD.format(Number(c.regularBalance) || 0)}</dd>
          ${c.promo ? `<dt>Deferred-interest balance</dt><dd class="mono">${moneyUSD.format(Number(c.promo.balance) || 0)}</dd>` : ''}
          <dt>Statement minimum</dt><dd class="mono">${moneyUSD.format(Number(c.minimumPayment) || 0)}</dd>
          <dt>Payment due</dt><dd>${this.creditCardDate(c.dueDate)}</dd>
          <dt>Planned monthly payment</dt><dd class="mono">${moneyUSD.format(Number(c.plannedPayment ?? c.minimumPayment) || 0)}</dd>
        </dl>
        ${c.promo && Number(c.promo.balance) > 0 ? `
          <div class="mt-credit-panel">
            <strong>Promo expires ${this.creditCardDate(c.promo.expires)}</strong>
            ${c.promo.deferredInterest != null ? `<p class="mt-card-note">${moneyUSD.format(Number(c.promo.deferredInterest) || 0)} in deferred interest on this statement. Not part of the balance above; it can grow before expiration.</p>` : ''}
            ${this.creditCardEstimateHTML(c, today)}
          </div>` : this.creditCardEstimateHTML(c, today)}
      </article>`).join('') + (cards.length ? `
        <p class="mt-card-note">Card estimates assume no new charges, a steady payment, monthly interest and the split you enter. Your issuer may split payments differently. Update the balances from each statement; a checking CSV can’t tell how the card applied your payment.</p>
        <p class="mt-card-note">Compare this card with your loans in Forecaster → Debt snowball. For Checking, link the card to its existing monthly payment in Forecaster. Saving a card here doesn’t create a new bill.</p>` : '');
  }

  openCreditCardEditor(btn) {
    const cards = this.state.creditCards || [];
    const id = btn?.dataset.cardId;
    const card = cards.find(c => c.id === id);
    if (id && !card) return;
    const today = MoneyPlan.localDate(new Date());
    const c = card || {name:'', asOf:today};
    const esc = v => this.escapeHtml(String(v ?? ''));
    const field = (label, name, type, value, options='') =>
      `<label><span class="stat-label">${label}</span><input name="${name}" type="${type}" value="${esc(value)}" ${options}></label>`;
    const money = 'inputmode="decimal" maxlength="24"';
    const date = 'min="1900-01-01" max="2200-12-31" required';
    this.openModal(`
      <div class="modal-overlay active">
        <div class="modal" role="dialog" aria-modal="true" aria-labelledby="mtCreditTitle" style="max-width:540px;">
          <h2 id="mtCreditTitle">${card ? 'Edit Credit Card' : 'Add Credit Card'}</h2>
          <p class="mt-card-note">One card, one payment. Use your latest statement. A credit card doesn’t need a loan term. You can leave the planned payment and promo split blank.</p>
          <form id="mtCreditForm" class="mt-credit-form" novalidate>
            ${field('Card name','name','text',c.name,'required maxlength="90" placeholder="e.g. Store card"')}
            <div class="mt-credit-fields">
              ${field('Statement date','asOf','date',c.asOf,date)}
              ${field('Next payment due','dueDate','date',c.dueDate,date)}
              ${field('Regular balance ($)','regularBalance','text',c.regularBalance,money+' required')}
              ${field('Regular purchase APR (%)','apr','text',c.apr,'inputmode="decimal" maxlength="12" required')}
              ${field('Statement minimum ($)','minimumPayment','text',c.minimumPayment,money+' required')}
              ${field('Planned monthly payment ($)','plannedPayment','text',c.plannedPayment,money+' placeholder="Use statement minimum"')}
            </div>
            <label class="mt-credit-toggle"><input type="checkbox" name="hasPromo" ${c.promo?'checked':''}> Has a deferred-interest promotion</label>
            <fieldset id="mtCreditPromo" ${c.promo?'':'hidden disabled'}>
              <legend>Deferred-interest promotion</legend>
              <p class="mt-card-note">Enter this balance separately. Don’t include it in the regular balance above.</p>
              <div class="mt-credit-fields">
                ${field('Promo payoff balance ($)','promoBalance','text',c.promo?.balance,money+' required')}
                ${field('Promo expiration date','expires','date',c.promo?.expires,date)}
                ${field('Deferred interest so far ($)','deferredInterest','text',c.promo?.deferredInterest,money+' placeholder="Optional"')}
                ${field('Of each payment, to promo ($)','plannedShare','text',c.promo?.plannedShare,money+' placeholder="Optional"')}
              </div>
              <p class="mt-card-note">Only fill in the payment split if you want to model that amount reaching the promo. This doesn’t change how the issuer applies payments.</p>
            </fieldset>
            <div class="mt-credit-panel" data-credit-preview hidden aria-label="Payoff preview">
              <strong>Payoff preview</strong>
              <div data-credit-preview-content></div>
            </div>
            <p id="mtCreditError" class="mt-credit-error" role="alert" tabindex="-1" hidden></p>
            <div class="mt-card-actions">
              ${card?'<button type="button" class="btn btn-sm btn-danger" data-credit-delete>Delete card</button>':''}
              <button type="button" class="btn" data-action="closeModal">Cancel</button>
              <button type="submit" class="btn btn-primary">${card?'Save card':'Add card'}</button>
            </div>
          </form>
        </div>
      </div>`);
    const form = document.getElementById('mtCreditForm');
    const promo = document.getElementById('mtCreditPromo');
    const value = k => form.elements.namedItem(k).value.trim();
    const number = k => MoneyCards.parseAmount(value(k), k === 'apr');
    const optional = k => value(k) === '' ? null : number(k);
    const error = form.querySelector('[role="alert"]');
    const clearError = () => {
      error.hidden = true;
      for (const input of form.querySelectorAll('[aria-invalid="true"]')) {
        input.removeAttribute('aria-invalid');
        input.removeAttribute('aria-describedby');
      }
    };
    const fail = (message, key) => {
      clearError();
      error.textContent = message;
      error.hidden = false;
      if (key) {
        const input = form.elements.namedItem(key);
        input.setAttribute('aria-invalid','true');
        input.setAttribute('aria-describedby',error.id);
      }
      // The message stays beside Save, instead of a native validation bubble
      // appearing off-screen above a scrolled mobile dialog.
      error.focus({preventScroll:true});
      error.scrollIntoView({block:'nearest'});
    };
    const read = () => ({
      name:value('name'), asOf:value('asOf'), dueDate:value('dueDate'),
      regularBalance:number('regularBalance'), apr:number('apr'),
      minimumPayment:number('minimumPayment'), plannedPayment:optional('plannedPayment'),
      promo:form.elements.hasPromo.checked ? {
        balance:number('promoBalance'), expires:value('expires'),
        deferredInterest:optional('deferredInterest'), plannedShare:optional('plannedShare')
      } : null
    });
    const preview = () => {
      const data = read();
      const panel = form.querySelector('[data-credit-preview]');
      const ready = [data.regularBalance,data.apr,data.minimumPayment].every(Number.isFinite) &&
        MoneyCards.validDate(data.dueDate) && MoneyCards.validDate(data.asOf) &&
        !Number.isNaN(data.plannedPayment) && (!data.promo || Number.isFinite(data.promo.balance) &&
          MoneyCards.validDate(data.promo.expires) && !Number.isNaN(data.promo.plannedShare));
      panel.hidden = !ready;
      if (ready) {
        const total = moneyUSD.format(MoneyCards.balance(data));
        const result = this.creditCardEstimateHTML(data, today);
        panel.querySelector('[data-credit-preview-content]').innerHTML =
          '<p class="mt-card-note">Total card balance: <strong>' + total + '</strong></p>' + result;
      }
    };
    form.addEventListener('input', () => { clearError(); preview(); });
    form.elements.hasPromo.addEventListener('change', () => {
      promo.hidden = promo.disabled = !form.elements.hasPromo.checked;
      preview();
    });
    const finish = (next, message) => {
      this.state.creditCards = next;
      if (!this._flushState()) {
        this.state.creditCards = cards;
        fail('The card could not be saved on this device. Your previous data is unchanged.');
        return;
      }
      this.closeModal();
      this.refreshCurrentView();
      this.showToast(message);
    };
    preview();
    form.addEventListener('submit', event => {
      event.preventDefault();
      if (!value('name')) return fail('Enter a card name.', 'name');
      const asOf = value('asOf'), dueDate = value('dueDate');
      if (!MoneyCards.validDate(asOf) || asOf > today) return fail('Enter the statement date. It can’t be in the future.', 'asOf');
      if (!MoneyCards.validDate(dueDate)) return fail('Enter the next payment due date.', 'dueDate');
      if (dueDate <= asOf) return fail('The next due date must be after the statement date.', 'dueDate');
      if (!Number.isFinite(number('regularBalance'))) return fail('Enter the regular balance. Use 0 if there’s no regular balance.', 'regularBalance');
      if (!Number.isFinite(number('apr'))) return fail('Enter the regular purchase APR from 0 to 100%.', 'apr');
      const minimumPayment = number('minimumPayment'), plannedPayment = optional('plannedPayment');
      if (!Number.isFinite(minimumPayment)) return fail('Enter the statement minimum payment.', 'minimumPayment');
      if (Number.isNaN(plannedPayment)) return fail('Enter a valid planned monthly payment or leave it blank.', 'plannedPayment');
      if (plannedPayment !== null && plannedPayment < minimumPayment) return fail('Enter a planned payment at least as large as the statement minimum.', 'plannedPayment');
      let promoTerms = null;
      if (form.elements.hasPromo.checked) {
        const expires = value('expires'), plannedShare = optional('plannedShare');
        if (!Number.isFinite(number('promoBalance'))) return fail('Enter the promo payoff balance.', 'promoBalance');
        if (Number.isNaN(optional('deferredInterest'))) return fail('Enter the deferred interest amount or leave it blank.', 'deferredInterest');
        if (Number.isNaN(plannedShare)) return fail('Enter an amount going to the promo or leave it blank.', 'plannedShare');
        if (!MoneyCards.validDate(expires)) return fail('Enter the promo expiration date.', 'expires');
        if (plannedShare !== null && plannedShare > (plannedPayment ?? minimumPayment)) return fail('Only part or all of the card payment can go to the promo.', 'plannedShare');
        promoTerms = {balance:number('promoBalance'), expires, deferredInterest:optional('deferredInterest'), plannedShare};
      }
      // Older phone browsers may not provide randomUUID. The ID is local only.
      let id = card?.id;
      if (!id) {
        let candidate = 'card_' + (globalThis.crypto?.randomUUID?.() ?? Date.now().toString(36));
        while (cards.some(existing => existing.id === candidate)) candidate += '_';
        id = candidate;
      }
      const data = {...read(), id, promo:promoTerms};
      const next = card ? cards.map(x => x.id === card.id ? data : x) : [...cards, data];
      finish(next, card?'Credit card updated':'Credit card added');
    });
    form.querySelector('[data-credit-delete]')?.addEventListener('click', () => {
      if (!confirm('Delete this saved credit card? Your transactions and recurring bills won’t change.')) return;
      finish(cards.filter(x => x.id !== card.id), 'Credit card deleted');
    });
    form.elements.namedItem('name').focus({preventScroll:true});
  }

  buildSimControlsHTML(loans) {
    return `
      <div style="margin-bottom:1rem;">
        <label class="stat-label">Loan</label>
        <select id="simLoanSelect" data-ui-change="h5">
          ${loans.map(l => `<option value="${this.escapeHtml(l.id)}">${this.escapeHtml(l.name)} — $${(parseFloat(l.balance) || 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</option>`).join('')}
        </select>
      </div>
      <div style="display:grid; grid-template-columns:1fr 1fr; gap:0.75rem;">
        <div>
          <label class="stat-label" style="display:flex; justify-content:space-between; align-items:center; gap:6px;">
            <span>P&amp;I Payment ($)</span>
            <button type="button" class="btn btn-sm"
                    style="padding:2px 8px; font-size:10px; line-height:1;"
                    data-ui-click="h17"
                    title="Recalculate from balance, rate & term">Auto</button>
          </label>
          <input type="number" id="simMinPayment" value="0" data-ui-input="h4">
        </div>
        <div>
          <label class="stat-label">Extra Payment ($)</label>
          <input type="number" id="simExtraPayment" value="0" data-ui-input="h5">
        </div>
      </div>
      <div style="font-size:0.7rem; color:var(--text-dim); margin-top:0.5rem; line-height:1.4;">
        <strong style="color:var(--text-muted);">P&amp;I</strong> is the part of your payment that pays down the loan.
        Escrow (taxes &amp; insurance) is separate and doesn't affect payoff.
      </div>`;
  }

  updateLoanEditorTotal() {
    const pi = parseFloat(document.getElementById('loanPI')?.value) || 0;
    const esc = parseFloat(document.getElementById('loanEscrow')?.value) || 0;
    const el = document.getElementById('loanTotalDisplay');
    const fee = this.getLoanPaymentFee({paymentFee: document.getElementById('loanPaymentFee')?.value});
    const current = Number(document.getElementById('loanCurrentPayment')?.value) || 0;
    if (el) el.innerText = moneyUSD.format(pi + esc + fee);
    const actual = document.getElementById('loanCurrentDebit');
    if (actual) {
      actual.hidden = fee === 0;
      actual.textContent = 'Including the fee, you pay ' + moneyUSD.format((current > 0 ? current : pi + esc) + fee) + ' per month.';
    }
  }

  renderDebtSimulation() {
    const loans = this.state.loans || [];
    if (!loans.length) return;
    const sel = document.getElementById('simLoanSelect');
    if (!sel) return;
    const loan = loans.find(l => l.id === sel.value);
    if (!loan) return;

    const bal = parseFloat(loan.balance) || 0;
    const rate = parseFloat(loan.rate) || 0;
    const totalMonths = this.getLoanMonths(loan);

    const autoPI = this.calculatePI(bal, rate, totalMonths);
    const storedPI = this.getLoanPI(loan);

    let pi;
    if (this._piManual) {
      pi = parseFloat(document.getElementById('simMinPayment')?.value) || 0;
    } else if (storedPI > 0) {
      pi = storedPI;
    } else {
      pi = autoPI;
    }

    const piEl = document.getElementById('simMinPayment');
    if (piEl && !this._piManual) piEl.value = pi.toFixed(2);

    const extra = parseFloat(document.getElementById('simExtraPayment')?.value) || 0;
    const resEl = document.getElementById('loanSimResults');
    if (!resEl) return;
    let comparison;
    try {
      comparison = MoneyDebt.compare({
        balanceCents: Math.round(bal * 100), apr: rate,
        requiredCents: Math.round(pi * 100), extraCents: Math.round(extra * 100)
      });
    } catch (error) {
      resEl.textContent = error.message;
      this.renderDebtChart([], []);
      return;
    }
    const {plan, baseline, monthsSaved} = comparison;
    if (plan.status !== 'paid_off') {
      const message = {
        negative_amortization: 'This payment does not cover modelled monthly interest. The balance grows.',
        interest_only: 'This payment does not reduce the principal.',
        cap: 'This payment does not pay off the balance within the 100-year model limit.'
      }[plan.status];
      resEl.textContent = message;
      this.renderDebtChart([], []);
      return;
    }
    const result = {...plan,totalInterest:plan.interestCents/100};
    const interestSaved = comparison.interestSavedCents === null ? null : comparison.interestSavedCents / 100;

    const yr = Math.floor(result.months / 12);
    const mo = result.months % 12;
    const monthsLabel = yr > 0 ? `${yr} yr${yr !== 1 ? 's' : ''}, ${mo} mo` : `${mo} mo`;
    const payoffDate = this.formatPayoffDate(result.payoffDate);

    const baselinePayoffDate = baseline.months === null ? '' : this.formatPayoffDate(baseline.payoffDate);
    const monthOne = plan.schedule[1];
    const interestMonth1 = (monthOne?.interestCents || 0) / 100;
    const principalMonth1 = (monthOne?.principalCents || 0) / 100;
    const paymentMonth1 = (monthOne?.paymentCents || 0) / 100;

    const totalPaid = bal + result.totalInterest;
    const interestRatio = bal > 0 ? (result.totalInterest / bal) * 100 : 0;

    const hasExtra = extra > 0;

    resEl.innerHTML = `
      <div style="margin-top:1rem; background:linear-gradient(180deg, rgba(0,229,255,0.06) 0%, rgba(0,229,255,0) 100%); border:1px solid rgba(0,229,255,0.2); border-radius:var(--radius-md); padding:1rem 1.1rem;">
        <div class="stat-label" style="font-size:0.7rem;">PAYOFF DATE</div>
        <div class="mono" style="font-size:1.6rem; font-weight:700; color:var(--accent-primary); line-height:1.1; margin-top:2px;">${payoffDate}</div>
        <div style="font-size:0.8rem; color:var(--text-muted); margin-top:2px;">In ${monthsLabel} from now</div>
      </div>

      <div style="margin-top:1rem; background:var(--bg-base); border:1px solid var(--border-subtle); border-radius:var(--radius-sm); padding:0.9rem 1rem;">
        <div class="stat-label" style="font-size:0.65rem; margin-bottom:0.6rem;">MONTH 1 BREAKDOWN · PRINCIPAL &amp; INTEREST ONLY</div>
        <div style="display:flex; justify-content:space-between; font-size:0.85rem; padding:0.15rem 0;">
          <span style="color:var(--text-muted);">Your payment</span>
          <span class="mono" style="font-weight:600;">$${paymentMonth1.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
        </div>
        <div style="display:flex; justify-content:space-between; font-size:0.85rem; padding:0.15rem 0;">
          <span style="color:var(--text-muted);">├─ Goes to interest</span>
          <span class="mono" style="color:var(--accent-negative);">$${interestMonth1.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
        </div>
        <div style="display:flex; justify-content:space-between; font-size:0.85rem; padding:0.15rem 0;">
          <span style="color:var(--text-muted);">└─ Goes to principal</span>
          <span class="mono" style="color:var(--accent-positive);">$${principalMonth1.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
        </div>
      </div>

      <div style="margin-top:0.75rem; background:var(--bg-base); border:1px solid var(--border-subtle); border-radius:var(--radius-sm); padding:0.9rem 1rem;">
        <div class="stat-label" style="font-size:0.65rem; margin-bottom:0.6rem;">LIFETIME TOTALS</div>
        <div style="display:flex; justify-content:space-between; font-size:0.85rem; padding:0.15rem 0;">
          <span style="color:var(--text-muted);">Total you'll pay</span>
          <span class="mono" style="font-weight:600;">$${totalPaid.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
        </div>
        <div style="display:flex; justify-content:space-between; font-size:0.85rem; padding:0.15rem 0;">
          <span style="color:var(--text-muted);">Total interest</span>
          <span class="mono" style="color:var(--accent-negative); font-weight:600;">$${result.totalInterest.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
        </div>
        <div style="display:flex; justify-content:space-between; font-size:0.8rem; padding:0.15rem 0; border-top:1px solid var(--border-subtle); margin-top:0.4rem; padding-top:0.5rem;">
          <span style="color:var(--text-dim);">Interest as % of loan</span>
          <span class="mono" style="color:var(--text-muted);">${interestRatio.toFixed(1)}%</span>
        </div>
      </div>

      ${hasExtra && interestSaved !== null ? `
      <div style="margin-top:0.75rem; background:rgba(0,255,157,0.06); border:1px solid rgba(0,255,157,0.25); border-radius:var(--radius-sm); padding:0.9rem 1rem;">
        <div class="stat-label" style="font-size:0.65rem; margin-bottom:0.6rem; color:var(--accent-positive);">✓ WITH $${extra.toFixed(2)} EXTRA / MO</div>
        <div style="display:flex; justify-content:space-between; font-size:0.85rem; padding:0.15rem 0;">
          <span style="color:var(--text-muted);">Payoff instead of</span>
          <span class="mono" style="color:var(--text-muted); text-decoration:line-through;">${baselinePayoffDate}</span>
        </div>
        <div style="display:flex; justify-content:space-between; font-size:0.85rem; padding:0.15rem 0;">
          <span style="color:var(--text-muted);">Payoff sooner by</span>
          <span class="mono" style="color:var(--accent-positive); font-weight:700;">${monthsSaved} mo (${(monthsSaved / 12).toFixed(1)} yr)</span>
        </div>
        <div style="display:flex; justify-content:space-between; font-size:0.85rem; padding:0.15rem 0;">
          <span style="color:var(--text-muted);">Interest saved</span>
          <span class="mono" style="color:var(--accent-positive); font-weight:700;">$${interestSaved.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
        </div>
      </div>` : hasExtra ? `<p>The required payment alone does not produce a payoff date in this estimate, so savings cannot be calculated.</p>` : `
      <div style="margin-top:0.75rem; background:var(--bg-base); border:1px dashed var(--border-subtle); border-radius:var(--radius-sm); padding:0.75rem 1rem; font-size:0.8rem; color:var(--text-muted); text-align:center;">
        💡 Try entering an <strong>Extra Payment</strong> above to see how much time and interest you can save.
      </div>`}
    `;

    resEl.insertAdjacentHTML('beforeend', '<p class="stat-label">Fixed-rate estimate with monthly interest. Excludes escrow, fees, and changes to rates or minimum payments.</p>');
    const chartRows = rows => rows.map(r => ({month:r.month,balance:r.balanceCents/100}));
    this.renderDebtChart(chartRows(result.schedule), baseline.status === 'paid_off' ? chartRows(baseline.schedule) : []);
  }

  onSimLoanChange() {
    this._piManual = false;
    const sel = document.getElementById('simLoanSelect');
    const extraEl = document.getElementById('simExtraPayment');

    if (sel && extraEl) {
      const loan = this.state.loans.find(l => l.id === sel.value);
      if (loan && loan.currentPayment) {
        const pi = this.getLoanPI(loan);
        const escrow = parseFloat(loan.escrow) || 0;
        const required = pi + escrow;
        const extra = Math.max(0, loan.currentPayment - required);
        extraEl.value = extra.toFixed(2);
      } else {
        extraEl.value = '0';
      }
    }
    this.renderDebtSimulation();
  }

  autoCalcPI() {
    this._piManual = false;
    this.renderDebtSimulation();
    this.showToast('P&I recalculated from loan terms');
  }

  markPIManual() {
    this._piManual = true;
    this.debouncedDebtSim();
  }

  renderDebtChart(schedule, baselineSchedule) {
    const canvas = document.getElementById('debtChart');
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    if (rect.width === 0 || rect.height === 0) return;
    const ctx = canvas.getContext('2d');
    const H = 240;
    canvas.width = rect.width * window.devicePixelRatio;
    canvas.height = H * window.devicePixelRatio;
    ctx.scale(window.devicePixelRatio, window.devicePixelRatio);
    ctx.clearRect(0, 0, rect.width, H);

    if (!schedule || schedule.length === 0) {
      ctx.fillStyle = '#8a8f9e'; ctx.font = '12px Inter'; ctx.textAlign = 'center';
      ctx.fillText('Adjust P&I to see the payoff projection.', rect.width / 2, H / 2);
      return;
    }

    const baseline = baselineSchedule && baselineSchedule.length ? baselineSchedule : schedule;
    const maxM = Math.max(schedule.length, baseline.length);
    const maxB = schedule[0].balance;
    const padL = 55, padR = 20, padT = 30, padB = 34;
    const chartW = rect.width - padL - padR;
    const chartH = H - padT - padB;
    const getX = m => padL + (m / maxM) * chartW;
    const getY = b => padT + (1 - b / maxB) * chartH;

    const legendY = 14;
    ctx.font = '600 10px Inter';
    ctx.textAlign = 'left';
    ctx.fillStyle = '#b26bff';
    ctx.fillRect(padL, legendY - 6, 10, 3);
    ctx.fillStyle = '#8a8f9e';
    ctx.fillText('Minimum', padL + 15, legendY);
    ctx.fillStyle = '#00e5ff';
    ctx.fillRect(padL + 90, legendY - 6, 10, 3);
    ctx.fillStyle = '#8a8f9e';
    ctx.fillText('Your plan', padL + 105, legendY);

    ctx.strokeStyle = 'rgba(255,255,255,0.06)'; ctx.lineWidth = 1;
    ctx.fillStyle = '#5a5e6b'; ctx.font = '10px JetBrains Mono'; ctx.textAlign = 'right';
    for (let i = 0; i <= 4; i++) {
      const y = padT + (chartH / 4) * i;
      ctx.beginPath(); ctx.moveTo(padL, y); ctx.lineTo(rect.width - padR, y); ctx.stroke();
      const val = maxB - (maxB / 4) * i;
      ctx.fillText(this.fmt(val), padL - 6, y + 3);
    }

    ctx.textAlign = 'center';
    const totalY = Math.ceil(maxM / 12);
    const yStep = Math.max(1, Math.ceil(totalY / 5));
    for (let y = 0; y <= totalY; y += yStep) {
      ctx.fillText(`Yr ${y}`, getX(y * 12), H - padB + 16);
    }

    ctx.beginPath(); ctx.strokeStyle = '#b26bff'; ctx.lineWidth = 2;
    ctx.setLineDash([5, 4]);
    baseline.forEach((d, i) => { const x = getX(d.month), y = getY(d.balance); if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y); });
    ctx.stroke();
    ctx.setLineDash([]);

    ctx.beginPath();
    schedule.forEach((d, i) => { const x = getX(d.month), y = getY(d.balance); if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y); });
    ctx.lineTo(getX(schedule[schedule.length - 1].month), padT + chartH);
    ctx.lineTo(getX(0), padT + chartH);
    ctx.closePath();
    const grad = ctx.createLinearGradient(0, padT, 0, padT + chartH);
    grad.addColorStop(0, 'rgba(0,229,255,0.25)');
    grad.addColorStop(1, 'rgba(0,229,255,0)');
    ctx.fillStyle = grad; ctx.fill();

    ctx.beginPath(); ctx.strokeStyle = '#00e5ff'; ctx.lineWidth = 2.5;
    schedule.forEach((d, i) => { const x = getX(d.month), y = getY(d.balance); if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y); });
    ctx.stroke();
  }

  openAddLoanModal() {
    this._openLoanEditor(null);
  }

  openEditLoanModal(btn) {
    const loan = this.state.loans.find(l => l.id === btn.dataset.loanId);
    if (!loan) return;
    this._openLoanEditor(loan);
  }

  filterLoanBills() {
    const q = (document.getElementById('loanFilterSearch')?.value || '').toLowerCase();
    const labels = document.querySelectorAll('#loanBillList label');
    labels.forEach(lbl => {
      const text = lbl.innerText.toLowerCase();
      lbl.style.display = text.includes(q) ? 'flex' : 'none';
    });
  }

  _openLoanEditor(loan) {
    const isEdit = !!loan;
    const l = loan || {
      id: '',
      name: '',
      balance: 0,
      rate: 5,
      term: 30,
      termUnit: 'years',
      minPayment: 0,
      escrow: 0,
      paymentFee: 0,
      currentPayment: 0,
      paymentFilter: ''
    };

    if (l.term === undefined && l.termYears !== undefined) {
      l.term = l.termYears;
      l.termUnit = 'years';
    }
    if (!l.balanceAsOf) {
      l.balanceAsOf = new Date().toISOString().split('T')[0];
    }

    const bal = parseFloat(l.initialBalance || l.balance) || 0;
    const rate = parseFloat(l.rate) || 0;
    const escrow = parseFloat(l.escrow) || 0;
    const totalPmt = parseFloat(l.minPayment) || 0;
    const term = parseFloat(l.term) || 30;
    const termUnit = l.termUnit || 'years';
    const currentPayment = parseFloat(l.currentPayment) || 0;

    let pi = Math.max(0, totalPmt - escrow);
    if (pi <= 0) {
      const months = termUnit === 'years' ? term * 12 : term;
      pi = this.calculatePI(bal, rate, months);
    }
    const fee = this.getLoanPaymentFee(l);
    const totalDisplay = pi + escrow + fee;

    let uniqueDescs = [...new Set(this.state.transactions
      .filter(t => t.status !== 'estimated' && t.category === 'Bills and Utilities' && t.amount < 0)
      .map(t => t.description)
    )].sort();

    let currentFilters = Array.isArray(l.paymentFilter) ? l.paymentFilter : (l.paymentFilter || '').split(',').map(s => s.trim()).filter(Boolean);

    currentFilters.forEach(f => {
      if (!uniqueDescs.some(d => d.toUpperCase().includes(f.toUpperCase()) || f.toUpperCase().includes(d.toUpperCase()))) {
        uniqueDescs.push(f);
      }
    });
    uniqueDescs.sort();

    const billCheckboxes = uniqueDescs.map(desc => {
      const isChecked = currentFilters.some(f => desc.toUpperCase().includes(f.toUpperCase()) || f.toUpperCase().includes(desc.toUpperCase()));
      return `
        <label style="display:flex; align-items:center; gap:0.5rem; padding:0.4rem 0.25rem; cursor:pointer; font-size:0.8rem; border-bottom: 1px solid var(--border-subtle);">
          <input type="checkbox" class="loan-bill-checkbox" value="${this.escapeHtml(desc)}" ${isChecked ? 'checked' : ''}>
          <span style="flex:1; white-space:nowrap; overflow:hidden; text-overflow:ellipsis;">${this.escapeHtml(desc)}</span>
        </label>
      `;
    }).join('');

    this.openModal(`
      <div class="modal-overlay active">
        <div class="modal" style="max-width:520px;">
          <h2 style="font-size:1.2rem; font-weight:700; margin-bottom:1rem;">${isEdit ? 'Edit Loan' : 'Add New Loan'}</h2>
          <input type="hidden" id="editLoanId" value="${this.escapeHtml(l.id)}">
          <div style="display:flex; flex-direction:column; gap:0.85rem;">
            <div>
              <label class="stat-label">Loan Name</label>
              <input type="text" id="loanName" value="${this.escapeHtml(l.name)}" placeholder="e.g. Mortgage, Car Loan">
            </div>

            <div style="display:grid; grid-template-columns:1fr 1fr; gap:0.75rem;">
              <div>
                <label class="stat-label">Balance ($)</label>
                <input type="number" step="0.01" id="loanBalance" value="${bal.toFixed(2)}">
              </div>
              <div>
                <label class="stat-label">Balance As Of</label>
                <input type="date" id="loanBalanceDate" value="${l.balanceAsOf}">
              </div>
            </div>
            <div style="font-size:0.65rem; color:var(--text-dim); margin-top:-0.25rem; line-height:1.3;">
              Enter your current balance and leave the date as today to only track future payments. Or enter your original loan amount and change the date to the loan's start date to calculate the current balance from your history.
            </div>

            <div style="display:grid; grid-template-columns:1fr 1fr; gap:0.75rem; margin-top:0.25rem;">
              <div>
                <label class="stat-label">Interest Rate (%)</label>
                <input type="number" step="0.01" id="loanRate" value="${rate}">
              </div>
              <div>
                <label class="stat-label">Term</label>
                <div style="display:flex; gap:0.5rem;">
                  <input type="number" id="loanTerm" value="${term}" style="flex:1;">
                  <select id="loanTermUnit" style="width:90px;">
                    <option value="years" ${termUnit === 'years' ? 'selected' : ''}>Years</option>
                    <option value="months" ${termUnit === 'months' ? 'selected' : ''}>Months</option>
                  </select>
                </div>
              </div>
            </div>

            <div style="background:var(--bg-base); border:1px solid var(--border-subtle); border-radius:var(--radius-sm); padding:0.9rem 1rem; margin-top:0.25rem;">
              <div class="stat-label" style="font-size:0.65rem; margin-bottom:0.6rem;">MONTHLY PAYMENT</div>
              <div style="display:grid; grid-template-columns:1fr 1fr; gap:0.75rem;">
                <div>
                  <label class="stat-label">Principal &amp; Interest ($)</label>
                  <input type="number" step="0.01" id="loanPI" value="${pi.toFixed(2)}">
                </div>
                <div>
                  <label class="stat-label">Escrow ($)</label>
                  <input type="number" step="0.01" id="loanEscrow" value="${escrow.toFixed(2)}">
                </div>
              </div>
              <div style="margin-top:0.7rem;">
                <label class="stat-label" for="loanPaymentFee">Fee included in each payment ($)</label>
                <input type="number" min="0" max="999999999" step="0.01" inputmode="decimal" id="loanPaymentFee" value="${fee.toFixed(2)}" aria-describedby="loanFeeHelp">
                <p id="loanFeeHelp" style="font-size:0.75rem; color:var(--text-muted); margin-top:0.35rem;">Enter a fee only if it’s included in the same bank debit. It doesn’t count toward the loan.</p>
              </div>
              <div style="display:flex; justify-content:space-between; align-items:center; margin-top:0.75rem; padding-top:0.6rem; border-top:1px solid var(--border-subtle);">
                <span style="font-size:0.8rem; color:var(--text-muted);">Required payment + fee</span>
                <span id="loanTotalDisplay" class="mono" style="font-size:1rem; font-weight:700; color:var(--accent-primary);">
                  $${totalDisplay.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                </span>
              </div>
            </div>

            <div style="margin-top:0.25rem;">
              <label class="stat-label" for="loanCurrentPayment">Currently paying before fee ($)</label>
              <input type="number" step="0.01" id="loanCurrentPayment" value="${currentPayment.toFixed(2)}">
              <div style="font-size:0.65rem; color:var(--text-dim); margin-top:4px;">
                Enter the amount before the fee, including any escrow or extra payment. Leave at $0 to use the required payment.
              </div>
              <p id="loanCurrentDebit" ${fee ? '' : 'hidden'} style="font-size:0.75rem; color:var(--text-muted); margin-top:0.35rem;">Including the fee, you pay ${moneyUSD.format((currentPayment || pi + escrow) + fee)} per month.</p>
            </div>

            <div>
              <label class="stat-label">Payment Filters (Matches Transactions)</label>
              <div style="position: relative; margin-bottom: 0.5rem;">
                <input type="text" id="loanFilterSearch" placeholder="Search bills..." data-ui-input="h6" style="padding-left: 2rem; border-color: var(--border-glow);">
                <span style="position: absolute; left: 0.75rem; top: 50%; transform: translateY(-50%); opacity: 0.5; font-size: 0.9rem;">🔍</span>
              </div>
              <div id="loanBillList" style="max-height: 160px; overflow-y: auto; background: var(--bg-base); border: 1px solid var(--border-subtle); border-radius: var(--radius-sm); padding: 0.25rem 0.5rem;">
                ${billCheckboxes || '<div style="color:var(--text-muted); font-size:0.8rem; padding:0.5rem;">No "Bills and Utilities" transactions found.</div>'}
              </div>
            </div>
          </div>
          <div style="display:flex; justify-content:${isEdit ? 'space-between' : 'flex-end'}; gap:0.5rem; margin-top:1.5rem;">
            ${isEdit ? `<button class="btn btn-danger btn-sm" data-action="deleteLoan">Delete</button>` : ''}
            <div style="display:flex; gap:0.5rem;">
              <button class="btn" data-action="closeModal">Cancel</button>
              <button class="btn btn-primary" data-action="${isEdit ? 'saveEditedLoan' : 'saveLoan'}">${isEdit ? 'Save' : 'Add Loan'}</button>
            </div>
          </div>
        </div>
      </div>`);
  }

  saveLoan() {
    const name = document.getElementById('loanName').value.trim();
    const bal = parseFloat(document.getElementById('loanBalance').value) || 0;
    const balDate = document.getElementById('loanBalanceDate').value;
    const rate = parseFloat(document.getElementById('loanRate').value);
    const term = parseInt(document.getElementById('loanTerm').value) || 30;
    const termUnit = document.getElementById('loanTermUnit').value;
    const pi = parseFloat(document.getElementById('loanPI').value) || 0;
    const esc = parseFloat(document.getElementById('loanEscrow').value) || 0;
    const currentPmt = parseFloat(document.getElementById('loanCurrentPayment').value) || 0;
    const paymentFee = this.readLoanPaymentFee();
    if (paymentFee === null) return;

    const checkedBoxes = Array.from(document.querySelectorAll('.loan-bill-checkbox:checked')).map(cb => cb.value);

    if (!name || isNaN(rate)) { alert('Please fill in name and rate.'); return; }
    const minPayment = pi + esc;
    this.state.loans.push({
      id: `loan_${Date.now()}`,
      name, balance: bal, initialBalance: bal, balanceAsOf: balDate,
      rate, minPayment, escrow: esc, paymentFee, term, termUnit, currentPayment: currentPmt, paymentFilter: checkedBoxes
    });
    this.recalculateLoanBalances();
    this.saveState();
    this.closeModal();
    this.refreshCurrentView();
    this.showToast(`Loan "${name}" added`);
  }

  saveEditedLoan() {
    const id = document.getElementById('editLoanId').value;
    const l = this.state.loans.find(x => x.id === id);
    if (!l) return;
    const paymentFee = this.readLoanPaymentFee();
    if (paymentFee === null) return;
    l.paymentFee = paymentFee;
    l.name = document.getElementById('loanName').value.trim();
    l.initialBalance = parseFloat(document.getElementById('loanBalance').value) || 0;
    l.balanceAsOf = document.getElementById('loanBalanceDate').value;
    l.rate = parseFloat(document.getElementById('loanRate').value) || 0;
    l.term = parseInt(document.getElementById('loanTerm').value) || 30;
    l.termUnit = document.getElementById('loanTermUnit').value;
    const pi = parseFloat(document.getElementById('loanPI').value) || 0;
    const esc = parseFloat(document.getElementById('loanEscrow').value) || 0;
    l.minPayment = pi + esc;
    l.escrow = esc;
    l.currentPayment = parseFloat(document.getElementById('loanCurrentPayment').value) || 0;

    l.paymentFilter = Array.from(document.querySelectorAll('.loan-bill-checkbox:checked')).map(cb => cb.value);

    this._piManual = false;
    this.recalculateLoanBalances();
    this.saveState();
    this.closeModal();
    this.refreshCurrentView();
    this.showToast('Loan updated');
  }

  deleteLoan() {
    const id = document.getElementById('editLoanId').value;
    if (!confirm('Delete this loan?')) return;
    this.state.loans = this.state.loans.filter(l => l.id !== id);
    this.saveState();
    this.closeModal();
    this.refreshCurrentView();
    this.showToast('Loan deleted');
  }

  recalculateLoanBalances({ persist = true } = {}) {
    if (!this.state.loans || !this.state.loans.length) return;
    this.state.loans.forEach(loan => {
      let filters = loan.paymentFilter;
      if (typeof filters === 'string') filters = filters.split(',').map(f => f.trim()).filter(Boolean);
      if (Array.isArray(filters)) filters = filters.map(f => f.trim()).filter(Boolean);
      if (!filters || !filters.length) {
        loan.balance = parseFloat(loan.initialBalance) || 0;
        return;
      }

      const asOf = loan.balanceAsOf || new Date().toISOString().split('T')[0];
      const payments = this.state.transactions.filter(t => {
        if (t.deletedAt || t.status === 'estimated' || t.transferId || t.amount >= 0 || !t.description) return false;
        if (t.date <= asOf) return false;
        const desc = t.description.toUpperCase();
        return filters.some(f => desc.includes(f.toUpperCase()));
      });

      let bal = parseFloat(loan.initialBalance) || 0;

      if (payments.length > 0) {
        payments.sort((a, b) => new Date(a.date) - new Date(b.date));
        const mr = ((parseFloat(loan.rate) || 0) / 100) / 12;
        const escrow = Math.max(0, parseFloat(loan.escrow) || 0);
        const fee = this.getLoanPaymentFee(loan);
        payments.forEach(p => {
          const amt = Math.max(0, Math.abs(parseFloat(p.amount) || 0) - escrow - fee);
          const interest = bal * mr;
          let principal = amt - interest;
          if (principal < 0) principal = 0;
          bal = Math.round((bal - principal) * 100) / 100;
          if (bal < 0) bal = 0;
        });
      }
      loan.balance = bal;
    });
    if (persist) this.saveState();
  }

  calculatePaycheck() {
    const get = (id, def) => {
      const raw = document.getElementById(id)?.value;
      const v = parseFloat(raw);
      return isNaN(v) ? def : v;
    };

    const hourly = get('payHourlyRate', 17);
    const hours = get('payHours', 40);
    const weeks = get('payWeeks', 52);
    const benefits = get('payBenefits', 0);
    const fedRate = get('payFederalRate', 12);
    const stateCode = document.getElementById('payState')?.value || this.state.selectedState;
    const period = document.getElementById('payPeriod')?.value || 'yearly';

    const weeklyGross = hourly * hours;
    const annualGross = weeklyGross * weeks;

    const stateData = (this.state.taxStates || []).find(s => s.code === stateCode);
    let stateTax = 0;
    let effectiveStateRate = 0;
    if (stateData) {
      stateTax = this.calculateProgressiveTax(annualGross, stateData.brackets);
      effectiveStateRate = annualGross > 0 ? (stateTax / annualGross) * 100 : 0;
    }

    const fedTax = annualGross * (fedRate / 100);
    const ss = annualGross * 0.062;
    const med = annualGross * 0.0145;
    const totalTax = fedTax + stateTax + ss + med;
    const annualBenefits = benefits * 12;
    const annualNet = annualGross - totalTax - annualBenefits;

    const divisors = { weekly: 52, biweekly: 26, monthly: 12, yearly: 1 };
    const div = divisors[period] || 1;
    const periodLabel = { weekly: 'Weekly', biweekly: 'Bi-Weekly', monthly: 'Monthly', yearly: 'Yearly' }[period];

    const pGross = annualGross / div;
    const pNet = annualNet / div;
    const pFed = fedTax / div;
    const pState = stateTax / div;
    const pSS = ss / div;
    const pMed = med / div;
    const pBenefits = annualBenefits / div;

    let bracketBreakdown = '';
    if (stateData && stateData.brackets.length > 1 && annualGross > 0) {
      const rows = [];
      for (const b of stateData.brackets) {
        if (annualGross <= b.min) break;
        const taxable = Math.min(annualGross, b.max) - b.min;
        if (taxable <= 0) continue;
        const taxAtBracket = taxable * (b.rate / 100);
        const maxLabel = b.max >= MAX_BRACKET ? '+' : `$${b.max.toLocaleString()}`;
        rows.push(`<div style="display:flex; justify-content:space-between; font-size:0.75rem; padding:0.15rem 0;">
          <span style="color:var(--text-muted);">$${b.min.toLocaleString()} - ${maxLabel} @ ${b.rate}%</span>
          <span class="mono" style="color:var(--accent-negative);">$${(taxAtBracket / div).toFixed(2)}</span>
        </div>`);
      }
      if (rows.length > 0) {
        bracketBreakdown = `<div style="margin-top:0.75rem; padding-top:0.6rem; border-top:1px solid var(--border-subtle);">
          <div class="stat-label" style="font-size:0.65rem; margin-bottom:0.4rem;">${this.escapeHtml(stateData.name)} Brackets (${periodLabel})</div>
          ${rows.join('')}
        </div>`;
      }
    }

    const el = document.getElementById('paycheckResults');
    if (!el) return;
    el.innerHTML = `
      <div style="text-align:center; padding:1.5rem 1rem; background:linear-gradient(180deg, rgba(0,255,157,0.08) 0%, rgba(0,255,157,0) 100%); border-radius:var(--radius-md); border:1px solid rgba(0,255,157,0.2);">
        <div class="stat-label" style="justify-content:center;">NET TAKE HOME (${periodLabel.toUpperCase()})</div>
        <div class="mono" style="font-size:2.5rem; font-weight:700; color:var(--accent-positive); line-height:1.1;">$${pNet.toFixed(2)}</div>
      </div>
      <div style="text-align:center; padding:0.75rem 1rem 0.5rem;">
        <div class="stat-label" style="justify-content:center;">GROSS (${periodLabel.toUpperCase()})</div>
        <div class="mono" style="font-size:1.2rem; font-weight:600; color:var(--text-main);">$${pGross.toFixed(2)}</div>
      </div>
      <details style="background:var(--bg-base); border-radius:var(--radius-sm); border:1px solid var(--border-subtle); padding:0.5rem 1rem; margin-top:0.5rem;">
        <summary style="cursor:pointer; font-weight:600; font-size:0.85rem; color:var(--text-muted); padding:0.4rem 0; user-select:none;">Deductions Breakdown</summary>
        <div style="display:grid; grid-template-columns:1fr 1fr; gap:0.5rem; font-size:0.85rem; padding-top:0.5rem;">
          <div>Federal (${fedRate}%): <span class="mono" style="color:var(--accent-negative);">$${pFed.toFixed(2)}</span></div>
          <div>${stateData ? this.escapeHtml(stateData.name) : 'State'} (${effectiveStateRate.toFixed(2)}%): <span class="mono" style="color:var(--accent-negative);">$${pState.toFixed(2)}</span></div>
          <div>Social Security: <span class="mono" style="color:var(--accent-negative);">$${pSS.toFixed(2)}</span></div>
          <div>Medicare: <span class="mono" style="color:var(--accent-negative);">$${pMed.toFixed(2)}</span></div>
          <div>Benefits: <span class="mono" style="color:var(--accent-negative);">$${pBenefits.toFixed(2)}</span></div>
        </div>
        ${bracketBreakdown}
      </details>`;
  }

  openTaxBracketModal() {
    const states = this.state.taxStates || [];
    const selected = this.state.selectedState || states[0]?.code;
    const current = states.find(s => s.code === selected) || states[0];

    this.openModal(`
      <div class="modal-overlay active">
        <div class="modal" style="max-width:700px;">
          <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:1rem;">
            <h2 style="font-size:1.2rem; font-weight:700;">⚙ State Tax Brackets</h2>
            <button class="btn btn-sm" data-action="closeModal">Close</button>
          </div>
          <div style="display:grid; grid-template-columns: 1fr auto; gap:0.5rem; margin-bottom:1rem;">
            <div>
              <label class="stat-label">Select State</label>
              <select id="tbStateSelect" data-ui-change="h6">
                ${states.map(s => `<option value="${this.escapeHtml(s.code)}" ${s.code === selected ? 'selected' : ''}>${this.escapeHtml(s.name)} (${this.escapeHtml(s.code)})</option>`).join('')}
              </select>
            </div>
            <div style="display:flex; align-items:flex-end;">
              <button class="btn btn-sm btn-primary" data-action="newTaxState">+ New State</button>
            </div>
          </div>

          <div id="tbEditor"></div>

          <div style="display:flex; justify-content:space-between; gap:0.5rem; margin-top:1.5rem; flex-wrap:wrap;">
            <div style="display:flex; gap:0.5rem;">
              <button class="btn btn-danger btn-sm" data-action="deleteTaxState">Delete State</button>
              <button class="btn btn-sm" data-action="resetTaxBrackets" title="Restore all default state brackets">↺ Reset to Defaults</button>
            </div>
            <div style="display:flex; gap:0.5rem;">
              <button class="btn" data-action="closeModal">Cancel</button>
              <button class="btn btn-primary" data-action="saveTaxBrackets">Save Brackets</button>
            </div>
          </div>
        </div>
      </div>`);
    if (current) this.loadBracketEditor(current.code);
  }

  loadBracketEditor(code) {
    const state = (this.state.taxStates || []).find(s => s.code === code);
    const editor = document.getElementById('tbEditor');
    if (!editor) return;
    if (!state) { editor.innerHTML = ''; return; }

    this.editingStateCode = code;

    const rowsHtml = state.brackets.map((b, i) => `
      <div style="display:grid; grid-template-columns: 1fr 1fr 1fr auto; gap:0.5rem; align-items:center; margin-bottom:0.4rem;" data-bracket-row="${i}">
        <input type="number" step="0.01" placeholder="Min $" value="${b.min}" data-bracket-min="${i}">
        <input type="number" step="0.01" placeholder="Max $" value="${b.max >= MAX_BRACKET ? '' : b.max}" data-bracket-max="${i}" title="Leave empty for top bracket">
        <input type="number" step="0.01" placeholder="Rate %" value="${b.rate}" data-bracket-rate="${i}">
        <button class="btn btn-sm btn-danger" data-action="removeBracketRow" data-index="${i}">✕</button>
      </div>`).join('');

    editor.innerHTML = `
      <div style="background:var(--bg-base); padding:1rem; border-radius:var(--radius-md); border:1px solid var(--border-glow);">
        <div style="display:grid; grid-template-columns: 1fr 1fr; gap:0.5rem; margin-bottom:1rem;">
          <div><label class="stat-label">State Code</label><input type="text" id="tbStateCode" value="${this.escapeHtml(state.code)}" maxlength="4"></div>
          <div><label class="stat-label">State Name</label><input type="text" id="tbStateName" value="${this.escapeHtml(state.name)}"></div>
        </div>
        <div class="stat-label" style="margin-bottom:0.5rem;">Brackets (Min $ | Max $ | Rate %)</div>
        <div style="font-size:0.7rem; color:var(--text-dim); margin-bottom:0.5rem;">Leave Max empty for the top bracket (no upper limit).</div>
        <div id="tbBracketRows">${rowsHtml}</div>
        <button class="btn btn-sm" data-action="addBracketRow" style="margin-top:0.5rem;">+ Add Bracket</button>
      </div>`;
  }

  addBracketRow() {
    const rows = document.getElementById('tbBracketRows');
    if (!rows) return;
    const i = rows.querySelectorAll('[data-bracket-row]').length;
    const row = document.createElement('div');
    row.style.cssText = 'display:grid; grid-template-columns: 1fr 1fr 1fr auto; gap:0.5rem; align-items:center; margin-bottom:0.4rem;';
    row.setAttribute('data-bracket-row', i);
    row.innerHTML = `
      <input type="number" step="0.01" placeholder="Min $" data-bracket-min="${i}">
      <input type="number" step="0.01" placeholder="Max $" data-bracket-max="${i}">
      <input type="number" step="0.01" placeholder="Rate %" data-bracket-rate="${i}">
      <button class="btn btn-sm btn-danger" data-action="removeBracketRow" data-index="${i}">✕</button>`;
    rows.appendChild(row);
  }

  removeBracketRow(btn) {
    const row = btn.closest('[data-bracket-row]');
    if (row) row.remove();
  }

  saveTaxBrackets() {
    const code = document.getElementById('tbStateCode')?.value.trim().toUpperCase();
    const name = document.getElementById('tbStateName')?.value.trim();
    if (!code || !name) { alert('Enter a state code and name.'); return; }

    const brackets = [];
    const rows = document.querySelectorAll('#tbBracketRows [data-bracket-row]');
    rows.forEach(row => {
      const min = parseFloat(row.querySelector('[data-bracket-min]')?.value) || 0;
      const maxInput = row.querySelector('[data-bracket-max]')?.value;
      const max = maxInput === '' ? MAX_BRACKET : (parseFloat(maxInput) || MAX_BRACKET);
      const rate = parseFloat(row.querySelector('[data-bracket-rate]')?.value) || 0;
      brackets.push({ min, max, rate });
    });
    brackets.sort((a, b) => a.min - b.min);

    if (brackets.length === 0) { alert('Add at least one bracket.'); return; }

    const idx = (this.state.taxStates || []).findIndex(s => s.code === this.editingStateCode);
    const entry = { code, name, brackets };
    if (idx >= 0) this.state.taxStates[idx] = entry;
    else this.state.taxStates.push(entry);

    this.state.selectedState = code;
    this.saveState();
    this.closeModal();
    this.refreshCurrentView();
    this.showToast(`Saved ${name} brackets`);
  }

  deleteTaxState() {
    const code = document.getElementById('tbStateCode')?.value.trim().toUpperCase();
    if (!code) return;
    if (!confirm(`Delete tax brackets for ${code}?`)) return;
    this.state.taxStates = (this.state.taxStates || []).filter(s => s.code !== code);
    if (this.state.selectedState === code) {
      this.state.selectedState = this.state.taxStates[0]?.code || null;
    }
    this.saveState();
    this.closeModal();
    this.refreshCurrentView();
    this.showToast(`Deleted ${code}`);
  }

  resetTaxBrackets() {
    if (!confirm(
      'Reset to default state brackets?\n\n' +
      'This will restore Oklahoma, Kansas, Colorado, Texas, and Florida. ' +
      'Any custom states you have added will be removed.'
    )) return;
    this.state.taxStates = JSON.parse(JSON.stringify(DEFAULT_TAX_STATES));
    this.state.selectedState = 'OK';
    this.saveState();
    this.closeModal();
    this.refreshCurrentView();
    this.showToast('Reset to default state brackets');
  }

  newTaxState() {
    this.editingStateCode = null;
    const editor = document.getElementById('tbEditor');
    if (!editor) return;
    editor.innerHTML = `
      <div style="background:var(--bg-base); padding:1rem; border-radius:var(--radius-md); border:1px solid var(--border-glow);">
        <div style="display:grid; grid-template-columns: 1fr 1fr; gap:0.5rem; margin-bottom:1rem;">
          <div><label class="stat-label">State Code</label><input type="text" id="tbStateCode" placeholder="e.g. KS" maxlength="4"></div>
          <div><label class="stat-label">State Name</label><input type="text" id="tbStateName" placeholder="e.g. Kansas"></div>
        </div>
        <div class="stat-label" style="margin-bottom:0.5rem;">Brackets (Min $ | Max $ | Rate %)</div>
        <div style="font-size:0.7rem; color:var(--text-dim); margin-bottom:0.5rem;">Leave Max empty for the top bracket (no upper limit).</div>
        <div id="tbBracketRows">
          <div style="display:grid; grid-template-columns: 1fr 1fr 1fr auto; gap:0.5rem; align-items:center; margin-bottom:0.4rem;" data-bracket-row="0">
            <input type="number" step="0.01" placeholder="Min $" value="0" data-bracket-min="0">
            <input type="number" step="0.01" placeholder="Max $" data-bracket-max="0">
            <input type="number" step="0.01" placeholder="Rate %" data-bracket-rate="0">
            <button class="btn btn-sm btn-danger" data-action="removeBracketRow" data-index="0">✕</button>
          </div>
        </div>
        <button class="btn btn-sm" data-action="addBracketRow" style="margin-top:0.5rem;">+ Add Bracket</button>
      </div>`;
  }

  syncForecaster() {
    const now=new Date();
    const ymd=d=>[d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-');
    const end=new Date(now.getFullYear(),now.getMonth(),now.getDate()+89);
    const events=MoneyPlan.buildEvents(this.state,{account:'CHECKING',startDate:ymd(now),endDate:ymd(end)})
      .filter(t=>t.source==='recurring'&&t.kind!=='transfer');
    let inc=0,fix=0;const months=90/(365.2425/12);
    for(const event of events){
      if(event.cents>0&&event.kind==='income')inc+=event.cents/100/months;
      else if(event.cents<0)fix+=-event.cents/100/months;
    }

    const incEl = document.getElementById('fcAvgIncome');
    const fixEl = document.getElementById('fcAvgFixed');

    // Check if the user has already typed in values that are different from the calculation
    const currentInc = parseFloat(incEl?.value) || 0;
    const currentFix = parseFloat(fixEl?.value) || 0;
    const calcInc = parseFloat(inc.toFixed(2));
    const calcFix = parseFloat(fix.toFixed(2));

    // Only warn if the user has data in the fields AND it doesn't match the new calculation
    const needsOverwrite = (currentInc > 0 && currentInc !== calcInc) || (currentFix > 0 && currentFix !== calcFix);

    if (needsOverwrite) {
      if (!confirm("This will overwrite your currently entered Income and Fixed Expenses with the averages for scheduled Checking transactions in the next 90 days, excluding transfers.\n\nDo you want to proceed?")) {
        return; // User clicked Cancel, abort the sync
      }
    }

    if (incEl) incEl.value = inc.toFixed(2);
    if (fixEl) fixEl.value = fix.toFixed(2);

    this.renderForecaster();
    this.showToast('Monthly averages updated from '+events.length+' upcoming scheduled entries.');
  }

  _formatScenarioFreq(freq) {
    if (!freq) return 'Monthly';
    const int = Math.max(1, freq.interval || 1);
    const word = (freq.freq || 'months').replace(/s$/, '');
    return int === 1 ? `Every ${word}` : `Every ${int} ${word}s`;
  }

  renderForecaster() {
    const gi = id => parseFloat(document.getElementById(id)?.value) || 0;
    const avgInc = gi('fcAvgIncome');
    const avgFix = gi('fcAvgFixed');
    const avgVar = gi('fcAvgVariable');

    const classic = ForecasterUI.effectiveClassic(this.state.scenarios);
    const scenSum = classic.reduce((sum, scenario) => sum + this.computeScenarioImpact(scenario), 0)
      + (document.getElementById('moneyPlanner')?.monthlyPlanDelta || 0);
    const netFull = avgInc - avgFix - avgVar + scenSum;
    const netBills = avgInc - avgFix + scenSum;

    const cards = document.getElementById('forecastOutputCards');
    if (cards) cards.innerHTML = `
    <div class="forecast-col-card">
      <div class="stat-label">NET MONTHLY SURPLUS (FULL)</div>
      <div class="stat-value mono" style="color:${netFull >= 0 ? 'var(--accent-positive)' : 'var(--accent-negative)'}">$${netFull.toFixed(2)}</div>
      <div class="stat-subtext">Includes Income, Bills, Flex & Scenarios</div>
    </div>
    <div class="forecast-col-card">
      <div class="stat-label">NET SURPLUS (BILLS ONLY)</div>
      <div class="stat-value mono" style="color:${netBills >= 0 ? 'var(--accent-primary)' : 'var(--accent-negative)'}">$${netBills.toFixed(2)}</div>
      <div class="stat-subtext">Income minus Fixed Bills & Scenarios</div>
    </div>`;

  }

  renderAPY() {
    const gv = id => {
      const value = Number(document.getElementById(id)?.value);
      return Number.isFinite(value) ? Math.max(0, value) : 0;
    };
    const years = Math.min(30, Math.max(1, parseInt(document.getElementById('apyYears')?.value, 10) || 5));
    const months = years * 12;
    const {total, balances, interest, withdrawals} = MoneyDebt.projectSavings({
      principal:gv('apyPrincipal'), apy:gv('apyRate'), monthly:gv('apyMonthly'), withdrawal:gv('apyWithdrawal'), months
    });

    const sum = document.getElementById('apySummary');
    if (sum) sum.innerHTML = `
      <div style="display:grid; grid-template-columns:1fr 1fr; gap:1rem; background:var(--bg-base); padding:1rem; border-radius:var(--radius-sm); border:1px solid var(--border-subtle);">
        <div><div class="stat-label">PROJECTED END BALANCE</div>
          <div class="stat-value mono" style="color:var(--accent-positive); font-size:1.3rem;">$${total.toFixed(2)}</div></div>
        <div><div class="stat-label">TOTAL INTEREST EARNED</div>
          <div class="stat-value mono" style="color:var(--accent-primary); font-size:1.3rem;">$${interest.toFixed(2)}</div></div>
      </div>
      ${withdrawals < gv('apyWithdrawal') * months - 0.005 ? `<p>Withdrew only $${withdrawals.toFixed(2)} of the requested $${(gv('apyWithdrawal') * months).toFixed(2)} because funds ran out.</p>` : ''}`;

    const canvas = document.getElementById('apyChart');
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    if (rect.width === 0 || rect.height === 0) return;
    const ctx = canvas.getContext('2d');
    canvas.width = rect.width * window.devicePixelRatio;
    canvas.height = 220 * window.devicePixelRatio;
    ctx.scale(window.devicePixelRatio, window.devicePixelRatio);
    ctx.clearRect(0, 0, rect.width, 220);

    const minV = Math.min(...balances);
    const maxV = Math.max(...balances);
    const pad = (maxV - minV) * 0.1 || 10;
    const startY = 30, endY = 180, ch = endY - startY;
    const getX = i => 50 + (i / months) * (rect.width - 70);
    const getY = v => endY - ((v - (minV - pad)) / ((maxV + pad) - (minV - pad))) * ch;

    ctx.strokeStyle = 'rgba(255,255,255,0.08)'; ctx.fillStyle = '#5a5e6b';
    ctx.font = '10px JetBrains Mono'; ctx.textAlign = 'right';
    for (let i = 0; i <= 4; i++) {
      const y = startY + (ch / 4) * i;
      ctx.beginPath(); ctx.moveTo(50, y); ctx.lineTo(rect.width - 20, y); ctx.stroke();
      ctx.fillText(this.fmt(maxV + pad - ((maxV + pad - (minV - pad)) / 4) * i), 45, y + 3);
    }
    ctx.textAlign = 'center';
    const yStep = Math.max(1, Math.ceil(years / 6));
    for (let i = 0; i <= years; i += yStep) {
      ctx.fillText(`Yr ${i}`, getX(i * 12), endY + 18);
    }
    ctx.beginPath(); ctx.strokeStyle = '#00e5ff'; ctx.lineWidth = 2.5;
    balances.forEach((v, i) => { const x = getX(i), y = getY(v); if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y); });
    ctx.stroke();
  }

  updateApySource() {
    const src = document.getElementById('apySource')?.value;
    const input = document.getElementById('apyPrincipal');
    if (!input) return;
    if (src === 'VAULTS') input.value = this.getBalances('SAVINGS').vaults.toFixed(2);
    else if (src === 'CHECKING') input.value = this.getBalances('CHECKING').available.toFixed(2);
    this.renderAPY();
  }

  renderCharts() {
    try {
      if (this.currentTab === 'dashboard') this.renderDashDonut();
      else if (this.currentTab === 'checking') this.renderCheckingChart();
      else if (this.currentTab === 'networth') { this.renderNetWorthChart(); this.renderDonutChart(); }
      else if (this.currentTab === 'debts') this.renderDebtSimulation();
      else if (this.currentTab === 'forecaster') this.renderForecasterChart();
      else if (this.currentTab === 'apy') this.renderAPY();
      else if (this.currentTab === 'calendar') this.renderCalendarChart();
    } catch (e) { console.error("Chart error:", e); }
  }

  renderCheckingChart() {
    const canvas = document.getElementById('checkingChart');
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    if (rect.width === 0 || rect.height === 0) return;
    const ctx = canvas.getContext('2d');
    canvas.width = rect.width * window.devicePixelRatio;
    canvas.height = 260 * window.devicePixelRatio;
    ctx.scale(window.devicePixelRatio, window.devicePixelRatio);
    ctx.clearRect(0, 0, rect.width, 260);

    const txs = this.getOrderedLedger('CHECKING');
    if (txs.length === 0) {
      ctx.fillStyle = '#8a8f9e'; ctx.font = '14px Inter'; ctx.textAlign = 'center';
      ctx.fillText('No data', rect.width / 2, 130); return;
    }
    const range = this.chartRanges.checking || 'week';
    const latest = new Date(txs[txs.length - 1].date);
    let start = new Date(latest);
    if (range === 'week') start.setDate(start.getDate() - 7);
    else if (range === 'month') start.setMonth(start.getMonth() - 1);
    else start.setFullYear(start.getFullYear() - 1);

    const timeline = [];
    const iter = new Date(start);
    if (range === 'year') {
      iter.setDate(1);
      while (iter <= latest) { timeline.push(new Date(iter)); iter.setMonth(iter.getMonth() + 1); }
    } else {
      while (iter <= latest) { timeline.push(new Date(iter)); iter.setDate(iter.getDate() + 1); }
    }
    const data = [];
    let idx = 0, bal = 0;
    while (idx < txs.length && new Date(txs[idx].date) < start) { bal = parseFloat(txs[idx].balance) || 0; idx++; }
    timeline.forEach(date => {
      while (idx < txs.length && new Date(txs[idx].date) <= date) { bal = parseFloat(txs[idx].balance) || 0; idx++; }
      data.push({ date, balance: bal });
    });
    const vals = data.map(d => d.balance);
    const minV = Math.min(...vals), maxV = Math.max(...vals);
    const pad = (maxV - minV) * 0.1 || 10;
    const startY = 30, endY = 220, ch = endY - startY;
    const pts = data.map((d, i) => {
      const x = 50 + (i / Math.max(1, data.length - 1)) * (rect.width - 70);
      const n = (d.balance - (minV - pad)) / ((maxV + pad) - (minV - pad));
      return { x, y: endY - n * ch, date: d.date };
    });
    ctx.strokeStyle = 'rgba(255,255,255,0.08)'; ctx.fillStyle = '#5a5e6b';
    ctx.font = '10px JetBrains Mono'; ctx.textAlign = 'right';
    for (let i = 0; i <= 4; i++) {
      const y = startY + (ch / 4) * i;
      ctx.beginPath(); ctx.moveTo(50, y); ctx.lineTo(rect.width - 20, y); ctx.stroke();
      ctx.fillText(this.fmt(maxV + pad - ((maxV + pad - (minV - pad)) / 4) * i), 45, y + 3);
    }
    ctx.beginPath(); ctx.strokeStyle = '#00e5ff'; ctx.lineWidth = 2.5;
    pts.forEach((p, i) => { if (i === 0) ctx.moveTo(p.x, p.y); else ctx.lineTo(p.x, p.y); });
    ctx.stroke();
    const grad = ctx.createLinearGradient(0, startY, 0, endY);
    grad.addColorStop(0, 'rgba(0,229,255,0.25)'); grad.addColorStop(1, 'rgba(0,229,255,0)');
    ctx.lineTo(pts[pts.length - 1].x, endY); ctx.lineTo(pts[0].x, endY); ctx.closePath();
    ctx.fillStyle = grad; ctx.fill();

    ctx.fillStyle = '#5a5e6b'; ctx.font = '10px JetBrains Mono'; ctx.textAlign = 'center';
    const maxL = Math.floor((rect.width - 70) / 60);
    const step = Math.max(1, Math.ceil(pts.length / maxL));
    const mn = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
    for (let i = 0; i < pts.length; i += step) {
      const d = new Date(pts[i].date);
      const lbl = range === 'year' ? mn[d.getMonth()] : `${d.getMonth() + 1}/${d.getDate()}`;
      ctx.fillText(lbl, pts[i].x, endY + 18);
    }
  }

  renderNetWorthChart() {
    const canvas = document.getElementById('networthChart');
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    if (rect.width === 0 || rect.height === 0) return;
    const ctx = canvas.getContext('2d');
    canvas.width = rect.width * window.devicePixelRatio;
    canvas.height = 260 * window.devicePixelRatio;
    ctx.scale(window.devicePixelRatio, window.devicePixelRatio);
    ctx.clearRect(0, 0, rect.width, 260);

    const allTxs = [...this.getOrderedLedger('CHECKING'), ...this.getOrderedLedger('SAVINGS')]
      .sort((a,b)=>String(a.date).localeCompare(String(b.date)));
    const vaultTotal = this.getBalances('SAVINGS').vaults;
    if (allTxs.length === 0) {
      ctx.fillStyle = '#8a8f9e'; ctx.font = '14px Inter'; ctx.textAlign = 'center';
      ctx.fillText('No data', rect.width / 2, 130); return;
    }
    const range = this.chartRanges.networth || 'year';
    const latest = new Date(allTxs[allTxs.length - 1].date);
    let start = new Date(latest);
    if (range === 'week') start.setDate(start.getDate() - 7);
    else if (range === 'month') start.setMonth(start.getMonth() - 1);
    else start.setFullYear(start.getFullYear() - 1);

    const timeline = [];
    const iter = new Date(start);
    if (range === 'year') {
      iter.setDate(1);
      while (iter <= latest) { timeline.push(new Date(iter)); iter.setMonth(iter.getMonth() + 1); }
    } else {
      while (iter <= latest) { timeline.push(new Date(iter)); iter.setDate(iter.getDate() + 1); }
    }
    let curC = 0, curS = 0, idx = 0;
    while (idx < allTxs.length && new Date(allTxs[idx].date) < start) {
      const tx = allTxs[idx];
      if (tx.account === 'CHECKING') curC = Number(tx.balance) || 0;
      if (tx.account === 'SAVINGS') curS = Number(tx.balance) || 0;
      idx++;
    }
    const data = timeline.map(date => {
      while (idx < allTxs.length && new Date(allTxs[idx].date) <= date) {
        const tx = allTxs[idx];
        if (tx.account === 'CHECKING') curC = Number(tx.balance) || 0;
        if (tx.account === 'SAVINGS') curS = Number(tx.balance) || 0;
        idx++;
      }
      return { date, balance: curC + curS + vaultTotal };
    });
    const vals = data.map(d => d.balance);
    const minV = Math.min(...vals), maxV = Math.max(...vals);
    const pad = (maxV - minV) * 0.1 || 10;
    const startY = 30, endY = 220, ch = endY - startY;
    const pts = data.map((d, i) => {
      const x = 50 + (i / Math.max(1, data.length - 1)) * (rect.width - 70);
      const n = (d.balance - (minV - pad)) / ((maxV + pad) - (minV - pad));
      return { x, y: endY - n * ch, date: d.date };
    });
    ctx.strokeStyle = 'rgba(255,255,255,0.08)'; ctx.fillStyle = '#5a5e6b';
    ctx.font = '10px JetBrains Mono'; ctx.textAlign = 'right';
    for (let i = 0; i <= 4; i++) {
      const y = startY + (ch / 4) * i;
      ctx.beginPath(); ctx.moveTo(50, y); ctx.lineTo(rect.width - 20, y); ctx.stroke();
      ctx.fillText(this.fmt(maxV + pad - ((maxV + pad - (minV - pad)) / 4) * i), 45, y + 3);
    }
    ctx.beginPath(); ctx.strokeStyle = '#b26bff'; ctx.lineWidth = 2.5;
    pts.forEach((p, i) => { if (i === 0) ctx.moveTo(p.x, p.y); else ctx.lineTo(p.x, p.y); });
    ctx.stroke();
    const grad = ctx.createLinearGradient(0, startY, 0, endY);
    grad.addColorStop(0, 'rgba(178,107,255,0.25)'); grad.addColorStop(1, 'rgba(178,107,255,0)');
    ctx.lineTo(pts[pts.length - 1].x, endY); ctx.lineTo(pts[0].x, endY); ctx.closePath();
    ctx.fillStyle = grad; ctx.fill();
    ctx.fillStyle = '#5a5e6b'; ctx.font = '10px JetBrains Mono'; ctx.textAlign = 'center';
    const maxL = Math.floor((rect.width - 70) / 60);
    const step = Math.max(1, Math.ceil(pts.length / maxL));
    const mn = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
    for (let i = 0; i < pts.length; i += step) {
      const d = new Date(pts[i].date);
      const lbl = range === 'year' ? mn[d.getMonth()] : `${d.getMonth() + 1}/${d.getDate()}`;
      ctx.fillText(lbl, pts[i].x, endY + 18);
    }
  }

  onDashSpendingChange(val) {
    this.spendingRange = val;
    this.renderDashDonut();
  }

  onSpendingRangeChange(val) {
    this.spendingRange = val;
    const input = document.getElementById('spendingCustomVal');
    if (input) input.style.display = val.startsWith('last_custom') ? 'block' : 'none';
    this.renderDonutChart();
  }

  onSpendingCustomInput(val) {
    this.spendingCustom = parseInt(val) || 1;
    this.renderDonutChart();
  }

  renderDashDonut() {
    const canvas = document.getElementById('dashCategoryDonut');
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    if (rect.width === 0 || rect.height === 0) return;

    const now = new Date(); now.setHours(23, 59, 59, 999);
    const start = new Date(now);
    let divisor = 1;
    const range = this.spendingRange;
    if (range === 'week_avg') { start.setDate(now.getDate() - 90); divisor = 90 / 7; }
    else if (range === 'month_avg') { start.setFullYear(now.getFullYear() - 1); divisor = 12; }
    else if (range === 'last_week') { start.setDate(now.getDate() - 7); }
    else { start.setDate(now.getDate() - 30); }

    const totals = {}; let grand = 0;
    const txsByCategory = {}; // NEW: Store raw transactions for the tooltip

    this.state.transactions.forEach(t => {
      if (t.deletedAt || t.status === 'estimated' || t.category === 'Transfers' || t.flow === 'Internal Transfer' || parseFloat(t.amount) >= 0) return;
      const txDate = new Date(t.date + 'T00:00:00');
      if (txDate < start || txDate > now) return;

      const c = t.category || 'Miscellaneous';
      const amt = Math.abs(parseFloat(t.amount) || 0) / divisor;

      totals[c] = (totals[c] || 0) + amt;
      grand += amt;

      if (!txsByCategory[c]) txsByCategory[c] = [];
      txsByCategory[c].push(t);
    });

    const legend = document.getElementById('dashCategoryLegend');

    if (grand === 0) {
      const ctx = canvas.getContext('2d');
      ctx.clearRect(0, 0, rect.width, 220);
      ctx.fillStyle = '#8a8f9e'; ctx.font = '12px Inter'; ctx.textAlign = 'center';
      ctx.fillText('No spending in this window', rect.width / 2, 110);
      if (legend) legend.innerHTML = '';
      this._donutData = null;
      return;
    }

    const entries = Object.entries(totals).sort((a, b) => b[1] - a[1]);
    const threshold = grand * 0.03;
    let other = 0; const display = [];
    entries.forEach(([c, v]) => v < threshold ? other += v : display.push([c, v]));
    if (other > 0) display.push(['Other', other]);

    // Save data for interactive hover math AND tooltips
    this._donutData = { display, grand, rect, txs: txsByCategory };

    // Bind hover events only once
    if (!canvas._hasInteractiveListeners) {
      canvas._hasInteractiveListeners = true;

      canvas.addEventListener('mousemove', (e) => {
        if (!this._donutData) return;
        const r = canvas.getBoundingClientRect();
        const x = e.clientX - r.left;
        const y = e.clientY - r.top;
        const cx = r.width / 2, cy = 110;
        const dx = x - cx, dy = y - cy;
        const dist = Math.sqrt(dx * dx + dy * dy);

        if (dist > 78 - 26 && dist < 78 + 10) {
          let angle = Math.atan2(dy, dx);
          if (angle < 0) angle += Math.PI * 2;

          let hovered = null;
          let startA = -Math.PI / 2;

          for (const [cat, val] of this._donutData.display) {
            const sliceA = (val / this._donutData.grand) * Math.PI * 2;
            let s = startA;
            let eA = startA + sliceA;

            let normS = s < 0 ? s + Math.PI * 2 : s;
            let normE = eA < 0 ? eA + Math.PI * 2 : eA;

            if (normS > normE) {
              if (angle >= normS || angle <= normE) { hovered = cat; break; }
            } else {
              if (angle >= normS && angle <= normE) { hovered = cat; break; }
            }
            startA += sliceA;
          }

          if (hovered) {
            canvas.style.cursor = 'pointer';
            this._drawDonut(hovered);
          } else {
            canvas.style.cursor = 'default';
            this._drawDonut(null);
          }
        } else {
          canvas.style.cursor = 'default';
          this._drawDonut(null);
        }
      });

      canvas.addEventListener('mouseleave', () => {
        canvas.style.cursor = 'default';
        this._drawDonut(null);
      });
    }

    // Build the legend with new hover attributes
    if (legend) {
      legend.innerHTML = display.map(([cat, val]) => {
        const cfg = CATEGORY_COLORS[cat] || CATEGORY_COLORS['Other'];
        const pct = ((val / grand) * 100).toFixed(1);
        return `<div class="legend-item" 
                     data-ui-mouseenter="h0" data-ui-value="${this.escapeHtml(cat)}"
                     data-ui-mouseleave="h0">
          <span style="width:8px;height:8px;border-radius:50%;background:${cfg.color};flex-shrink:0;"></span>
          <span style="white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${this.escapeHtml(cat)}</span>
          <span style="margin-left:auto;color:var(--text-muted);white-space:nowrap;">$${val.toFixed(0)} <span style="font-size:0.62rem;color:var(--text-dim);">(${pct}%)</span></span>
        </div>`;
      }).join('');
    }

    this._drawDonut(null);
  }

  _drawDonut(highlightCat) {
    if (!this._donutData) return;
    const canvas = document.getElementById('dashCategoryDonut');
    if (!canvas) return;

    const { display, grand, rect } = this._donutData;
    const ctx = canvas.getContext('2d');
    canvas.width = rect.width * window.devicePixelRatio;
    canvas.height = 220 * window.devicePixelRatio;
    ctx.scale(window.devicePixelRatio, window.devicePixelRatio);
    ctx.clearRect(0, 0, rect.width, 220);

    const cx = rect.width / 2, cy = 110, baseRadius = 78;
    let startA = -Math.PI / 2;

    display.forEach(([cat, val]) => {
      const sliceA = (val / grand) * Math.PI * 2;
      const endA = startA + sliceA;
      const cfg = CATEGORY_COLORS[cat] || CATEGORY_COLORS['Other'];

      // Expand the hovered slice
      const isHovered = cat === highlightCat;
      const radius = isHovered ? baseRadius + 6 : baseRadius;

      // Draw the slice
      ctx.beginPath();
      ctx.arc(cx, cy, radius, startA, endA);
      ctx.arc(cx, cy, radius - 26, endA, startA, true);
      ctx.closePath();
      ctx.fillStyle = cfg.color; ctx.fill();
      ctx.strokeStyle = '#0a0a0f'; ctx.lineWidth = 2; ctx.stroke();

      // --- Draw Percentage on the slice (if it's large enough) ---
      const pct = (val / grand) * 100;
      if (pct >= 6) {
        const midAngle = startA + (sliceA / 2);
        const midRadius = radius - 13; // Middle of the 26px thick ring
        const tx = cx + Math.cos(midAngle) * midRadius;
        const ty = cy + Math.sin(midAngle) * midRadius;

        ctx.fillStyle = '#0a0a0f'; // Dark text for contrast against bright slices
        ctx.font = '700 10px Inter';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(Math.round(pct) + '%', tx, ty);
      }

      startA = endA;
    });

    // Draw center text
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    if (highlightCat) {
      const val = display.find(d => d[0] === highlightCat)[1];
      const cfg = CATEGORY_COLORS[highlightCat] || CATEGORY_COLORS['Other'];
      const pct = ((val / grand) * 100).toFixed(1);

      // Category Name
      ctx.fillStyle = cfg.color;
      ctx.font = '600 11px Inter';
      ctx.fillText(highlightCat.substring(0, 14), cx, cy - 10);

      // Amount & Percentage
      ctx.fillStyle = '#f0f2f8';
      ctx.font = '700 13px JetBrains Mono';
      ctx.fillText('$' + val.toFixed(0) + ' (' + pct + '%)', cx, cy + 10);

    } else {
      // Default "Total Spent" state
      ctx.fillStyle = '#8a8f9e';
      ctx.font = '600 10px Inter';
      ctx.fillText('TOTAL SPENT', cx, cy - 10);

      ctx.fillStyle = '#f0f2f8';
      ctx.font = '700 16px JetBrains Mono';
      ctx.fillText('$' + grand.toFixed(0), cx, cy + 10);
    }
  }

  showLegendTooltip(e, cat) {
    let tooltip = document.getElementById('chartTooltip');
    if (!tooltip) {
      tooltip = document.createElement('div');
      tooltip.id = 'chartTooltip';
      tooltip.className = 'chart-tooltip';
      document.body.appendChild(tooltip);
    }

    const data = this._donutData;
    if (!data) return;

    let html = `<div style="font-weight:700; font-size:0.85rem; color:var(--accent-primary); margin-bottom:0.5rem;">${cat}</div>`;

    // Total
    const total = data.display.find(d => d[0] === cat)[1];
    html += `<div style="display:flex; justify-content:space-between; margin-bottom:0.4rem;">
                <span style="color:var(--text-muted);">Total Spent</span>
                <span class="mono" style="font-weight:700;">$${total.toFixed(2)}</span>
             </div>`;

    // Top Transactions
    if (cat !== 'Other' && data.txs[cat]) {
      const topTxs = data.txs[cat].sort((a, b) => Math.abs(b.amount) - Math.abs(a.amount)).slice(0, 3);

      if (topTxs.length > 0) {
        html += `<div style="font-size:0.7rem; color:var(--text-muted); margin-bottom:0.3rem; border-top:1px solid var(--border-subtle); padding-top:0.5rem;">Top Transactions:</div>`;
        html += `<div style="display:flex; flex-direction:column; gap:0.35rem;">`;
        topTxs.forEach(t => {
          html += `<div style="display:flex; justify-content:space-between; gap:0.5rem;">
                      <span style="white-space:nowrap; overflow:hidden; text-overflow:ellipsis; max-width:140px;">${this.escapeHtml(t.nickname || t.description)}</span>
                      <span class="mono" style="color:var(--accent-negative);">-$${Math.abs(t.amount).toFixed(2)}</span>
                   </div>`;
        });
        html += `</div>`;
      }
    } else if (cat === 'Other') {
      html += `<div style="font-size:0.7rem; color:var(--text-dim); margin-top:0.4rem;">Includes multiple smaller category totals.</div>`;
    }

    tooltip.innerHTML = html;
    tooltip.classList.add('active');

    // Position tooltip near mouse
    const rect = tooltip.getBoundingClientRect();
    let x = e.clientX + 15;
    let y = e.clientY + 15;

    // Prevent going off screen
    if (x + rect.width > window.innerWidth) x = e.clientX - rect.width - 15;
    if (y + rect.height > window.innerHeight) y = e.clientY - rect.height - 15;

    tooltip.style.left = x + 'px';
    tooltip.style.top = y + 'px';
  }

  hideLegendTooltip() {
    const tooltip = document.getElementById('chartTooltip');
    if (tooltip) tooltip.classList.remove('active');
  }

  renderForecasterChart() {
    const canvas = document.getElementById('forecasterChart');
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    if (rect.width === 0 || rect.height === 0) return;
    const ctx = canvas.getContext('2d');
    canvas.width = rect.width * window.devicePixelRatio;
    canvas.height = 220 * window.devicePixelRatio;
    ctx.scale(window.devicePixelRatio, window.devicePixelRatio);
    ctx.clearRect(0, 0, rect.width, 220);

    const gv = id => parseFloat(document.getElementById(id)?.value) || 0;
    const avgInc = gv('fcAvgIncome'), avgFix = gv('fcAvgFixed'), avgVar = gv('fcAvgVariable');
    let scenSum = 0;
    (this.state.scenarios || []).forEach(s => { scenSum += this.computeScenarioImpact(s); });
    const netFull = avgInc - avgFix - avgVar + scenSum;
    const netBills = avgInc - avgFix + scenSum;
    const start = this.getBalances('CHECKING').available + this.getBalances('SAVINGS').available + this.getBalances('SAVINGS').vaults;

    const range = this.chartRanges.forecaster || 'year';
    const today = new Date();
    const mnShort = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
    let num, stepF, stepB, lblFn;

    if (range === 'week') {
      num = 7;
      stepF = netFull / 30.4375;
      stepB = netBills / 30.4375;
      lblFn = i => {
        const d = new Date(today);
        d.setDate(d.getDate() + i);
        return `${d.getMonth() + 1}/${d.getDate()}`;
      };
    } else if (range === 'month') {
      num = 30;
      stepF = netFull / 30.4375;
      stepB = netBills / 30.4375;
      lblFn = i => {
        const d = new Date(today);
        d.setDate(d.getDate() + i);
        return `${d.getMonth() + 1}/${d.getDate()}`;
      };
    } else {
      num = 12;
      stepF = netFull;
      stepB = netBills;
      lblFn = i => {
        const d = new Date(today);
        d.setMonth(d.getMonth() + i);
        return mnShort[d.getMonth()];
      };
    }

    const dataF = [], dataB = [];
    let bf = start, bb = start;
    for (let i = 0; i <= num; i++) {
      dataF.push({ x: i, y: bf });
      dataB.push({ x: i, y: bb });
      bf += stepF;
      bb += stepB;
    }

    const allV = [...dataF.map(d => d.y), ...dataB.map(d => d.y)];
    const minV = Math.min(...allV), maxV = Math.max(...allV);
    const pad = (maxV - minV) * 0.1 || 10;
    const startY = 44, endY = 180, ch = endY - startY;
    const getX = i => 60 + (i / num) * (rect.width - 80);
    const getY = v => endY - ((v - (minV - pad)) / ((maxV + pad) - (minV - pad))) * ch;

    // Legend (top-left)
    ctx.font = '600 10px Inter';
    ctx.textAlign = 'left';
    ctx.fillStyle = '#00e5ff';
    ctx.fillRect(60, 14, 10, 3);
    ctx.fillStyle = '#8a8f9e';
    ctx.fillText('Full Net', 75, 20);
    ctx.fillStyle = '#b26bff';
    ctx.fillRect(155, 14, 10, 3);
    ctx.fillStyle = '#8a8f9e';
    ctx.fillText('Bills Only', 170, 20);

    // Range hint (top-right)
    const rangeLabel = range === 'week' ? '7 days' : range === 'month' ? '30 days' : '12 months';
    ctx.fillStyle = '#5a5e6b';
    ctx.textAlign = 'right';
    ctx.fillText(`Forward ${rangeLabel}`, rect.width - 20, 20);

    // Grid
    ctx.strokeStyle = 'rgba(255,255,255,0.08)';
    ctx.fillStyle = '#5a5e6b';
    ctx.font = '10px JetBrains Mono';
    ctx.textAlign = 'right';
    for (let i = 0; i <= 4; i++) {
      const y = startY + (ch / 4) * i;
      ctx.beginPath();
      ctx.moveTo(60, y);
      ctx.lineTo(rect.width - 20, y);
      ctx.stroke();
      ctx.fillText(this.fmt(maxV + pad - ((maxV + pad - (minV - pad)) / 4) * i), 55, y + 3);
    }

    // X labels
    ctx.textAlign = 'center';
    const st = Math.max(1, Math.ceil(num / 6));
    for (let i = 0; i <= num; i += st) ctx.fillText(lblFn(i), getX(i), endY + 18);

    // Full Net line
    ctx.beginPath();
    ctx.strokeStyle = '#00e5ff';
    ctx.lineWidth = 2.5;
    dataF.forEach((d, i) => {
      const x = getX(i), y = getY(d.y);
      if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    });
    ctx.stroke();

    // Bills Only line
    ctx.beginPath();
    ctx.strokeStyle = '#b26bff';
    ctx.lineWidth = 2.5;
    dataB.forEach((d, i) => {
      const x = getX(i), y = getY(d.y);
      if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    });
    ctx.stroke();

    // Endpoint dots
    ctx.beginPath();
    ctx.fillStyle = '#00e5ff';
    ctx.arc(getX(num), getY(dataF[num].y), 3.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.fillStyle = '#b26bff';
    ctx.arc(getX(num), getY(dataB[num].y), 3.5, 0, Math.PI * 2);
    ctx.fill();
  }

  openModal(html) {
    document.getElementById('modalContainer').innerHTML = html;
  }

  closeModal() {
    document.getElementById('modalContainer')?.replaceChildren();
  }

  /* ============================================================
     RULES MODAL — priority + exclude UI
     ============================================================ */
  openRulesModal() {
    const rules = this.state.customRules || [];
    const editingIndex = this.editingRuleIndex;
    const editRule = (editingIndex != null && rules[editingIndex]) ? rules[editingIndex] : null;
    this.editingRuleIndex = null;

    const catOpts = `<option value="">-- Leave Category Unchanged --</option>` +
      CATEGORIES.map(c => `<option value="${c}" ${editRule?.category === c ? 'selected' : ''}>${c}</option>`).join('');
    const matchLabels = { contains: 'Contains', exact: 'Exact', begins: 'Begins With', ends: 'Ends With' };
    const matchType = editRule?.matchType || 'contains';

    const ruleRow = (r, i) => `
      <div style="display:flex; justify-content:space-between; align-items:center; background:var(--bg-base); padding:0.5rem 0.75rem; border-radius:var(--radius-sm); border:1px solid var(--border-subtle); margin-bottom:0.5rem; gap:0.5rem;">
        <div style="display:flex; align-items:flex-start; gap:0.5rem; min-width:0; flex:1;">
          <span class="mono" style="font-size:0.7rem; color:var(--text-muted); background:var(--bg-elevated); padding:2px 6px; border-radius:4px; flex-shrink:0;">#${i + 1}</span>
          <div style="min-width:0;">
            <span class="badge badge-posted" style="font-size:0.6rem;">${matchLabels[r.matchType] || 'Contains'}</span>
            <strong style="font-family:var(--font-mono); font-size:0.8rem;">${this.escapeHtml(r.searchPattern)}</strong>
            ${r.doesNotContain ? `<span class="badge" style="background:rgba(255,61,113,0.15); color:var(--accent-negative); border:1px solid rgba(255,61,113,0.4); margin-left:4px; font-size:0.6rem;">≠ ${this.escapeHtml(r.doesNotContain)}</span>` : ''}
            ${r.nickname ? ` → <span style="color:var(--accent-primary); font-weight:600;">"${this.escapeHtml(r.nickname)}"</span>` : ''}
            ${r.category ? ` <span class="badge badge-posted" style="margin-left:4px;">${this.escapeHtml(r.category)}</span>` : ''}
          </div>
        </div>
        <div style="display:flex; gap:2px; flex-shrink:0;">
          <button class="btn btn-sm" data-action="moveRuleUp" data-index="${i}" ${i === 0 ? 'disabled style="opacity:0.3; cursor:not-allowed;"' : ''} title="Move up (higher priority)">↑</button>
          <button class="btn btn-sm" data-action="moveRuleDown" data-index="${i}" ${i === rules.length - 1 ? 'disabled style="opacity:0.3; cursor:not-allowed;"' : ''} title="Move down (lower priority)">↓</button>
          <button class="btn btn-sm" data-action="editRule" data-index="${i}" title="Edit rule">✏️</button>
          <button class="btn btn-sm btn-danger" data-action="deleteRule" data-index="${i}" title="Delete rule">🗑️</button>
        </div>
      </div>
    `;

    this.openModal(`
      <div class="modal-overlay active">
        <div class="modal" style="max-width:780px;">
          <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:1rem;">
            <h2 style="font-size:1.2rem; font-weight:700;">⚙ Active Rules</h2>
            <button class="btn btn-sm" data-action="closeModal">Close</button>
          </div>

          <div style="font-size:0.75rem; color:var(--text-muted); margin-bottom:1rem; padding:0.6rem 0.85rem; background:rgba(0,229,255,0.05); border:1px solid rgba(0,229,255,0.2); border-radius:var(--radius-sm); line-height:1.5;">
            <strong style="color:var(--accent-primary);">Priority order — first match wins.</strong>
            Rules are checked top-to-bottom. Use <strong>↑ / ↓</strong> to reorder.
            Use <strong>Does Not Contain</strong> to skip a rule when the description has an unwanted phrase
            (e.g. "Contains DONUT, Does Not Contain ROUNDUP").
          </div>

          <div style="background:var(--bg-base); padding:1rem; border-radius:var(--radius-md); border:1px solid var(--border-glow); margin-bottom:1.5rem;">
            <div style="font-weight:600; font-size:0.85rem; color:var(--accent-primary); margin-bottom:0.75rem;">${editRule ? '✏️ EDIT RULE' : '+ ADD NEW RULE'}</div>
            <input type="hidden" id="editingRuleIndex" value="${editingIndex != null ? editingIndex : ''}">
            <div style="display:grid; grid-template-columns:1fr 1fr; gap:0.5rem; margin-bottom:0.5rem;">
              <div><label class="stat-label">Search Text</label><input type="text" id="newRuleSearch" value="${editRule ? this.escapeHtml(editRule.searchPattern) : ''}" placeholder="e.g. DONUT"></div>
              <div>
                <label class="stat-label">Match Type</label>
                <select id="newRuleMatchType">
                  ${['contains', 'exact', 'begins', 'ends'].map(v =>
      `<option value="${v}" ${matchType === v ? 'selected' : ''}>${matchLabels[v]}</option>`
    ).join('')}
                </select>
              </div>
            </div>
            <div style="margin-bottom:0.5rem;">
              <label class="stat-label">Does Not Contain (Optional)</label>
              <input type="text" id="newRuleExclude" value="${editRule ? this.escapeHtml(editRule.doesNotContain || '') : ''}" placeholder="e.g. ROUNDUP — blocks this rule if the description contains this phrase">
              <div style="font-size:0.65rem; color:var(--text-dim); margin-top:3px;">
                Skip this rule whenever the description (or nickname) contains this phrase.
              </div>
            </div>
            <div style="display:grid; grid-template-columns:1fr 1fr; gap:0.5rem; margin-bottom:0.5rem;">
              <div><label class="stat-label">Nickname (Optional)</label><input type="text" id="newRuleNickname" value="${editRule ? this.escapeHtml(editRule.nickname || '') : ''}"></div>
              <div><label class="stat-label">Category (Optional)</label><select id="newRuleCategory">${catOpts}</select></div>
            </div>
            <div style="display:flex; justify-content:flex-end; gap:0.5rem;">
              ${editRule ? `<button class="btn btn-sm" data-action="cancelRuleEdit">Cancel</button>` : ''}
              <button class="btn btn-primary btn-sm" data-action="addNewRule">${editRule ? 'Update Rule' : 'Add Rule'}</button>
            </div>
          </div>

          <div>
            <h3 style="font-size:0.9rem; font-weight:600; color:var(--accent-primary); margin-bottom:0.5rem;">
              Saved Rules
              <span style="font-size:0.7rem; font-weight:400; color:var(--text-muted);">(priority order — first match wins)</span>
            </h3>
            ${rules.length === 0
        ? '<div style="color:var(--text-muted); font-size:0.85rem;">No custom rules yet.</div>'
        : rules.map(ruleRow).join('')}
          </div>
        </div>
      </div>`);
  }

  addNewRule() {
    const pattern = document.getElementById('newRuleSearch').value.trim();
    const matchType = document.getElementById('newRuleMatchType')?.value || 'contains';
    const doesNotContain = (document.getElementById('newRuleExclude')?.value || '').trim();
    const nickname = document.getElementById('newRuleNickname').value.trim();
    const category = document.getElementById('newRuleCategory').value;
    const editingIndexRaw = document.getElementById('editingRuleIndex')?.value;
    const editingIndex = editingIndexRaw !== '' ? parseInt(editingIndexRaw) : null;

    if (!pattern) { alert('Enter a search phrase.'); return; }
    if (!nickname && !category) { alert('Enter a nickname or category.'); return; }

    if (!this.state.customRules) this.state.customRules = [];

    if (editingIndex != null && this.state.customRules[editingIndex]) {
      const r = this.state.customRules[editingIndex];
      r.searchPattern = pattern;
      r.matchType = matchType;
      r.doesNotContain = doesNotContain;
      r.nickname = nickname;
      r.category = category;
    } else {
      this.state.customRules = this.state.customRules.filter(
        r => !(r.searchPattern.toLowerCase() === pattern.toLowerCase() &&
          (r.matchType || 'contains') === matchType)
      );
      this.state.customRules.push({ searchPattern: pattern, nickname, category, matchType, doesNotContain });
    }

    this.applyCustomRules();
    this.saveState();
    this.openRulesModal();
    this.showToast(editingIndex != null ? 'Rule updated' : 'Rule saved');
    this.renderTabContent(this.currentTab);
  }

  editRule(btn) {
    this.editingRuleIndex = parseInt(btn.dataset.index);
    this.openRulesModal();
  }

  cancelRuleEdit() {
    this.editingRuleIndex = null;
    this.openRulesModal();
  }

  deleteRule(btn) {
    const i = parseInt(btn.dataset.index);
    const rules = this.state.customRules || [];
    if (isNaN(i) || !rules[i]) return;
    if (!confirm(`Delete rule "${rules[i].searchPattern}"?`)) return;
    rules.splice(i, 1);
    this.applyCustomRules();
    this.saveState();
    this.editingRuleIndex = null;
    this.openRulesModal();
    this.renderTabContent(this.currentTab);
    this.showToast('Rule deleted');
  }

  moveRuleUp(btn) {
    const i = parseInt(btn.dataset.index);
    const rules = this.state.customRules;
    if (isNaN(i) || i <= 0 || !rules || !rules[i]) return;
    [rules[i - 1], rules[i]] = [rules[i], rules[i - 1]];
    this.applyCustomRules();
    this.recalculateVaultBalances();
    this.saveState();
    this.openRulesModal();
    this.renderTabContent(this.currentTab);
  }

  moveRuleDown(btn) {
    const i = parseInt(btn.dataset.index);
    const rules = this.state.customRules;
    if (isNaN(i) || !rules || i >= rules.length - 1) return;
    [rules[i + 1], rules[i]] = [rules[i], rules[i + 1]];
    this.applyCustomRules();
    this.recalculateVaultBalances();
    this.saveState();
    this.openRulesModal();
    this.renderTabContent(this.currentTab);
  }

  /* Fix #8: normalize dates from various bank formats */
  normalizeDateToISO(s) {
    if (!s) return '';
    let str = String(s).trim().replace(/"/g, '');
    if (/^\d{4}-\d{2}-\d{2}/.test(str)) return str.slice(0, 10);
    let m = str.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/);
    if (m) return `${m[3]}-${m[1].padStart(2, '0')}-${m[2].padStart(2, '0')}`;
    m = str.match(/^(\d{1,2})\/(\d{1,2})\/(\d{2})$/);
    if (m) {
      const yy = parseInt(m[3]);
      const year = yy >= 70 ? 1900 + yy : 2000 + yy;
      return `${year}-${m[1].padStart(2, '0')}-${m[2].padStart(2, '0')}`;
    }
    const d = new Date(str);
    if (!isNaN(d.getTime())) {
      return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    }
    return str;
  }

  openImportWizard(btn) {
    this.stagedFiles = [];
    this.moneyImportPlan = null;
    this.openModal(`
      <div class="modal-overlay active">
        <div class="modal" role="dialog" aria-modal="true" aria-labelledby="statementImportTitle">
          <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:1rem;">
            <h2 id="statementImportTitle" style="font-size:1.2rem; font-weight:700;">Import Bank CSV</h2>
            <button class="btn btn-sm" data-action="closeModal">Close</button>
          </div>
          <div style="border:2px dashed var(--border-glow); padding:2rem; text-align:center; border-radius:var(--radius-md); cursor:pointer;" data-action="triggerCsvUpload">
            <p>Click to browse CSV files</p>
            <p style="font-size:0.75rem; color:var(--text-dim); margin-top:0.5rem;">Standard and SOFI formats supported.</p>
          </div>
          <input type="file" id="csvInput" multiple accept=".csv" style="display:none">
          <div style="margin-top:1rem; background:var(--bg-base); padding:0.75rem; border-radius:var(--radius-sm); font-size:0.8rem; color:var(--text-muted);">
            Choose Checking or Savings for each file before importing.
          </div>
          <div id="importPreview" style="margin-top:1rem;"></div>
          <div id="moneyImportReview" style="margin-top:1rem;" hidden></div>
          <div style="display:flex; justify-content:flex-end; gap:0.5rem; margin-top:1.5rem;">
            <button class="btn" data-action="closeModal">Cancel</button>
            <button class="btn btn-primary" id="commitImportBtn" data-action="commitImport" disabled>Review statement</button>
          </div>
        </div>
      </div>`);
    document.getElementById('csvInput').addEventListener('change', (e) => this.handleCSVSelect(e));
  }

  triggerCsvUpload() {
    document.getElementById('csvInput')?.click();
  }

  clearMoneyImportReview() {
    this.moneyImportPlan=null;
    const panel=document.getElementById('moneyImportReview');
    if(panel){panel.replaceChildren();panel.hidden=true;}
    const button=document.getElementById('commitImportBtn');
    if(button)button.textContent='Review statement';
  }

  handleCSVSelect(evt) {
    this.clearMoneyImportReview();
    this.stagedFiles = Array.from(evt.target.files || []);
    const preview = document.getElementById('importPreview');
    preview.replaceChildren();
    for (const [i, file] of this.stagedFiles.entries()) {
      const label=document.createElement('label');
      label.style.display='block'; label.style.marginBottom='.5rem';
      label.textContent=file.name+' ';
      const select=document.createElement('select');
      select.id='money-import-account-'+i;
      select.add(new Option('Checking','CHECKING'));
      select.add(new Option('Savings','SAVINGS'));
      select.value=/saving/i.test(file.name)?'SAVINGS':'CHECKING';
      select.addEventListener('change',()=>this.clearMoneyImportReview());
      label.append(select);preview.append(label);
    }
    document.getElementById('commitImportBtn').disabled=!this.stagedFiles.length;
  }

  showMoneyImportReview(plan, button) {
    const panel=document.getElementById('moneyImportReview');
    if(!panel)return;
    panel.hidden=false;
    const pageSize=30;
    const pageCount=Math.ceil(plan.review.length/pageSize);
    const node=(parent,tag,text)=>{
      const el=document.createElement(tag);
      if(text!=null)el.textContent=text;
      parent.append(el);
      return el;
    };
    const render=()=>{
      panel.replaceChildren();
      const heading=node(panel,'h3','Review statement import');
      heading.tabIndex=-1;
      node(panel,'p',plan.additions.length+' new · '+plan.duplicate+' exact matches · '+plan.review.length+' to review');
      const details=node(panel,'p','Exact matches won’t be imported again. '+plan.skipped+' invalid or unsupported rows skipped. Nothing has been saved yet.');
      details.className='money-import-detail';
      const movement=node(panel,'p','');
      movement.dataset.importMovement='';
      movement.setAttribute('role','status');
      movement.className='money-import-movement';
      const movementNote=node(panel,'p','Net movement is the total of selected transactions, not your new account balance. Balances reported by the bank may change the final balance.');
      movementNote.className='money-import-detail';
      if(plan.additions.length){
        const newRows=node(panel,'details');
        newRows.className='money-import-detail';
        node(newRows,'summary','See new transactions ('+plan.additions.length+')');
        const list=node(newRows,'ul');
        let shown=0;
        const more=node(newRows,'button','Show 30 more');
        more.className='btn btn-sm';more.type='button';
        const reveal=()=>{
          for(const t of plan.additions.slice(shown,shown+pageSize)){
            node(list,'li',t.date+' · '+t.description+' · '+moneyUSD.format(t.amount)+' · '+
              (t.account==='SAVINGS'?'Savings':'Checking'));
          }
          shown+=pageSize;
          more.hidden=shown>=plan.additions.length;
        };
        more.addEventListener('click',reveal);
        reveal();
      }
      if(plan.review.length){
        node(panel,'h4','Check possible duplicates');
        const tip=node(panel,'p','Check a row only if you know it is a separate transaction. Unchecked rows will not be added.');
        tip.className='money-import-detail';
      }
      const from=plan.page*pageSize;
      plan.review.slice(from,from+pageSize).forEach((t,index)=>{
        const i=from+index;
        const label=node(panel,'label');
        label.style.cssText='display:flex;gap:.55rem;align-items:flex-start;padding:.5rem 0;overflow-wrap:anywhere;';
        const input=node(label,'input');
        input.type='checkbox';input.checked=plan.keep.has(i);
        node(label,'span',t.date+' · '+t.description+' · '+moneyUSD.format(t.amount)+' · '+(t.account==='SAVINGS'?'Savings':'Checking')+
          (t.bank===null?'':' · Bank balance '+moneyUSD.format(t.bank))+' · '+t.fileName);
        input.addEventListener('change',()=>{
          if(input.checked)plan.keep.add(i);else plan.keep.delete(i);
          updateLabel();
        });
      });
      if(pageCount>1){
        const next=(text,move,disabled)=>{
          const nav=node(panel,'button',text);nav.type='button';nav.className='btn btn-sm';nav.disabled=disabled;
          nav.addEventListener('click',()=>{plan.page+=move;render();updateLabel();panel.querySelector('h3')?.focus();});
        };
        next('Previous',-1,plan.page===0);
        node(panel,'span',' Page '+(plan.page+1)+' of '+pageCount+' ');
        next('Next',1,plan.page===pageCount-1);
      }
    };
    const updateLabel=()=>{
      const count=plan.additions.length+plan.keep.size;
      button.textContent=count?'Import '+count+' selected':'Finish without adding';
      const totals={CHECKING:0,SAVINGS:0};
      for(const t of plan.additions)totals[t.account]+=Math.round(t.amount*100);
      for(const i of plan.keep){const t=plan.review[i];totals[t.account]+=Math.round(t.amount*100);}
      panel.querySelector('[data-import-movement]').textContent='Net movement: Checking '+moneyUSD.format(totals.CHECKING/100)+
        ' · Savings '+moneyUSD.format(totals.SAVINGS/100);
    };
    render();
    updateLabel();
    panel.querySelector('h3')?.focus();
  }

  async commitImport() {
    if (!this.stagedFiles.length || this.moneyImportBusy) return;
    const pendingBtn=document.getElementById('commitImportBtn');
    if(!pendingBtn)return;
    const staged=this.stagedFiles.map((file,i)=>({file,account:document.getElementById('money-import-account-'+i)?.value || 'CHECKING'}));
    const original=this.state, selection=this.stagedFiles;
    const unchanged=()=>original===this.state && selection===this.stagedFiles && pendingBtn.isConnected &&
      !!pendingBtn.closest('.modal-overlay.active') && staged.every(({account},i)=>
        account===(document.getElementById('money-import-account-'+i)?.value||'CHECKING'));
    pendingBtn.disabled=true; this.moneyImportBusy=true;
    try {
      let plan=this.moneyImportPlan;
      if(!plan){
        const files=[];
        for(const {file,account} of staged){
          if(file.size>10_000_000)throw new Error(file.name+': choose a CSV under 10 MB.');
          try {
            const bytes=await file.arrayBuffer();
            const digest=globalThis.crypto?.subtle
              ? Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),n=>n.toString(16).padStart(2,'0')).join('')
              : null;
            files.push({account,fileName:file.name,digest,...readMoneyCsv(new TextDecoder().decode(bytes),this.normalizeDateToISO.bind(this))});
          }
          catch(error){throw new Error(file.name+': '+error.message);}
        }
        if(!unchanged())return;
        plan={...planMoneyCsvImport(original.transactions,files),keep:new Set(),page:0,original};
        this.moneyImportPlan=plan;
        this.showMoneyImportReview(plan,pendingBtn);
        return;
      }
      if(!unchanged() || plan.original!==original)return;
      const selected=plan.additions.concat(plan.review.filter((_,i)=>plan.keep.has(i)))
        .sort((a,b)=>a.statementOrder-b.statementOrder);
      const list=this.state.transactions;
      const pend=this.state.pendingItems;
      let count=0, checking=false;
      const batch=Date.now().toString(36);
      for(const t of selected){
        const rule=this._findMatchingRule(t.description,null);
        const fallback=CATEGORY_RULES.find(r=>t.description.toUpperCase().includes(r.contains));
        const category=rule?.category||fallback?.category||'Miscellaneous';
        // Match pending only with the same account, description and amount.
        const pendingIdx=pend.findIndex(p=>p.account===t.account&&typeof p.description==='string'&&p.description.trim().toLowerCase()===t.description.toLowerCase()&&Math.round(p.amount*100)===Math.round(t.amount*100)&&Math.abs(Date.parse(p.date)-Date.parse(t.date))<=259200000);
        if(pendingIdx>=0)pend.splice(pendingIdx,1);
        list.push({id:'tx_'+batch+'_'+String(count).padStart(6,'0')+'_'+Math.random().toString(36).slice(2,7),
          account:t.account,date:t.date,description:t.description,nickname:rule?.nickname||null,
          category,flow:CATEGORY_FLOW_MAP[category]||'Flexible Spending',amount:t.amount,balance:t.bank??0,
          balanceSource:t.bank===null?'calculated':'bank',status:'POSTED',...(t.bankImportId?{bankImportId:t.bankImportId}:{}),
          ...(t.csvSourceDigest?{csvSourceDigest:t.csvSourceDigest,csvSourceRow:t.csvSourceRow}:{})});
        if(t.account==='CHECKING')checking=true;
        count++;
      }
      this.clearMoneyImportReview();
      if(count){
        this.recalculateBalances();this.applyCustomRules();this.refreshAdjustedPaychecks();this.recalculateLoanBalances();
        this.state.lastImportDate=new Date().toISOString();
        this._flushState();
        this.renderTabContent(this.currentTab);
      }
      const notAdded=plan.review.length-plan.keep.size;
      const message=count+' added · '+plan.duplicate+' exact matches · '+(plan.skipped+notAdded)+' skipped';
      this.stagedFiles=[];
      this.openModal(`
        <div class="modal-overlay active">
          <div class="modal" role="dialog" aria-modal="true" aria-labelledby="statementImportDoneTitle">
            <h2 id="statementImportDoneTitle" tabindex="-1">${count?'Statement imported':'No transactions added'}</h2>
            <p class="money-import-detail">${message}</p>
            ${checking?'<p class="money-import-detail">Want to compare Money Tracker with your bank’s available Checking balance? You can reconcile now or do it later.</p>':''}
            <div style="display:flex;justify-content:flex-end;flex-wrap:wrap;gap:.5rem;margin-top:1rem;">
              ${checking?'<button class="btn" data-action="openReconcileModal">Reconcile Checking</button>':''}
              <button class="btn btn-primary" data-action="closeModal">Done</button>
            </div>
          </div>
        </div>`);
      document.getElementById('statementImportDoneTitle')?.focus();
    }catch(error){this.showToast(error.message);}
    finally{this.moneyImportBusy=false;pendingBtn.disabled=!this.stagedFiles.length;}
  }

  openAddPendingModal() {
    this.openModal(`
      <div class="modal-overlay active">
        <div class="modal">
          <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:1rem;">
            <h2 style="font-size:1.2rem; font-weight:700;">Add Pending Item</h2>
            <button class="btn btn-sm" data-action="closeModal">Close</button>
          </div>
          <div style="display:flex; flex-direction:column; gap:0.75rem;">
            <div><label class="stat-label">Account</label><select id="pendingAccount">
              <option value="CHECKING">Checking</option><option value="SAVINGS">Savings</option>
            </select></div>
            <div><label class="stat-label">Date</label><input type="date" id="pendingDate" value="${new Date().toISOString().split('T')[0]}"></div>
            <div><label class="stat-label">Description</label><input type="text" id="pendingDesc"></div>
            <div>
              <label class="stat-label">Amount ($)</label>
              <div style="display:flex; gap:0.5rem; align-items:center;">
                <input type="number" step="0.01" id="pendingAmount" style="flex:1;">
                <button class="btn btn-sm" data-ui-click="h18" style="padding:0 10px; font-weight:bold; font-size:1rem;" title="Flip between Income (+) and Expense (-)">+/-</button>
              </div>
            </div>
          </div>
          <div style="display:flex; justify-content:flex-end; gap:0.5rem; margin-top:1.5rem;">
            <button class="btn" data-action="closeModal">Cancel</button>
            <button class="btn btn-primary" data-action="savePendingItem">Save</button>
          </div>
        </div>
      </div>`);
  }

  savePendingItem() {
    const accEl = document.getElementById('pendingAccount');
    const dateEl = document.getElementById('pendingDate');
    const descEl = document.getElementById('pendingDesc');
    const amtEl = document.getElementById('pendingAmount');

    // Safety check
    if (!accEl || !dateEl || !descEl || !amtEl) {
      this.closeModal();
      return;
    }

    const acc = accEl.value;
    const date = dateEl.value;
    const desc = descEl.value.trim();
    const amt = parseFloat(amtEl.value);

    // If they left fields blank, just close
    if (!desc || isNaN(amt)) {
      this.closeModal();
      return;
    }

    // Add the new pending item to state
    this.state.pendingItems.push({
      id: `p_${Date.now()}`,
      account: acc,
      date: date,
      description: desc,
      nickname: this.getMatchingNickname(desc),
      amount: amt,
      status: 'pending'
    });

    this.saveState();
    this.closeModal();
    this.renderTabContent(this.currentTab);
    this.showToast('Pending item added');
  }

  startBankSync() {
    const ledger = this.getBalances('CHECKING').ledger;

    this.openModal(`
      <div class="modal-overlay active">
        <div class="modal" style="max-width:400px; text-align:center;">
          <h2 style="font-size:1.2rem; font-weight:700; margin-bottom:1rem;">⚖️ Bank Sync Check</h2>
          <p style="font-size:0.95rem; color:var(--text-muted); margin-bottom:1.5rem; line-height:1.5;">
            Does your bank show an Available Balance of exactly <strong>$${ledger.toFixed(2)}</strong> right now?
          </p>
          <div style="display:flex; gap:0.5rem; justify-content:center; flex-wrap:wrap;">
            <button class="btn btn-primary" data-action="closeModal" data-ui-click="h19">Yes, It Matches</button>
            <button class="btn" data-action="openReconcileModal">No, Let Me Fix It</button>
          </div>
        </div>
      </div>
    `);
  }

  openReconcileModal() {
    const ledger = this.getBalances('CHECKING').available;

    this.openModal(`
      <div class="modal-overlay active">
        <div class="modal" style="max-width:520px;">
          <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:1rem;">
            <h2 style="font-size:1.2rem; font-weight:700;">⚖️ Fix Your Balance</h2>
            <button class="btn btn-sm" data-action="closeModal">✕</button>
          </div>
          
          <p style="font-size:0.85rem; color:var(--text-muted); margin-bottom:1.25rem; line-height:1.4;">
            Your app's available balance is <strong>$${ledger.toFixed(2)}</strong>. Enter your bank's <strong>Actual Available Balance</strong> below to find out how much you need to put in pending items to make them match.
          </p>
          
          <div style="background:var(--bg-base); padding:1rem; border-radius:var(--radius-sm); margin-bottom:1.5rem;">
            <label class="stat-label">Bank's Actual Available Balance ($)</label>
            <input type="number" step="0.01" id="reconcileTargetBalance" value="${ledger.toFixed(2)}" data-ui-input="h7" data-ui-focus="h0" style="font-size:1.2rem; font-weight:700; color:var(--accent-primary);">
          </div>

          <div id="reconcileMathDisplay" role="status" aria-live="polite" style="margin-bottom:1.5rem; text-align:center;"></div>

          <div id="reconcileItemsContainer" style="display:none; margin-bottom:1rem;">
            <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:0.5rem;">
              <div style="font-weight:600; font-size:0.85rem; color:var(--accent-pending);">Pending Charges</div>
              <button class="btn btn-sm" data-ui-click="h20" style="border-color:var(--accent-pending); color:var(--accent-pending);">+ Add Item</button>
            </div>
            <div id="reconcileItemsList"></div>
            <div style="font-size:0.75rem; color:var(--text-dim); margin-top:0.5rem;">
              * Type amounts as positive numbers (e.g. 50.44, not -50.44).
            </div>
          </div>

          <div style="font-size:0.75rem; color:var(--text-pending); background:rgba(255,176,32,0.08); border:1px solid rgba(255,176,32,0.25); padding:0.75rem; border-radius:var(--radius-sm); margin-bottom:1rem; line-height:1.4;">
            💡 <strong>Auto-Fill:</strong> If you save with a gap remaining, the app will create a <em>"Pending Adjustment"</em> for the rest so your balance matches your bank exactly.
          </div>

          <div style="display:flex; justify-content:flex-end; gap:0.5rem; margin-top:1.5rem;">
            <button class="btn btn-sm" data-action="closeModal">Cancel</button>
            <button class="btn btn-primary btn-sm" data-action="saveReconcileItems">Save & Sync</button>
          </div>
        </div>
      </div>
    `);

    this.updateReconcileGap();
  }

  getReconcileDraft() {
    const target = document.querySelector('#modalContainer .modal-overlay.active #reconcileTargetBalance');
    if (!target) return null;
    // Parse user-entered dollars as integer cents, rather than summing floats.
    const cents = (value) => {
      const match = /^(-?)(?:(\d+)(?:\.(\d{0,2}))?|\.(\d{1,2}))$/.exec(value);
      if (!match) return null;
      const magnitude = Number(match[2] || 0) * 100 + Number((match[3] ?? match[4] ?? '').padEnd(2, '0'));
      if (!Number.isSafeInteger(magnitude)) return null;
      return match[1] ? -magnitude : magnitude;
    };

    const available = this.getBalances('CHECKING').available;
    const appCents = Number.isFinite(available) ? cents(available.toFixed(2)) : null;
    const bankCents = cents(target.value);
    if (bankCents === null || appCents === null || !Number.isSafeInteger(bankCents - appCents)) {
      return { error: 'Enter a valid available balance with up to two decimal places.' };
    }
    const gap = bankCents - appCents;
    const drafts = [];
    let added = 0;
    for (const row of target.closest('.modal').querySelectorAll('#reconcileItemsList > div')) {
      const input = row.querySelector('.reconcile-item-amount');
      if (!input.value && !input.validity.badInput) continue;
      const amount = cents(input.value);
      if (amount === null || !Number.isSafeInteger(added + Math.abs(amount))) {
        return { error: 'Enter pending amounts with up to two decimal places.' };
      }
      if (!amount) continue;
      added += Math.abs(amount);
      drafts.push({
        description: row.querySelector('.reconcile-item-desc').value.trim() || 'Pending Item',
        cents: Math.abs(amount)
      });
    }
    return { bankCents, appCents, gap, drafts, added, remaining: Math.abs(gap) - added };
  }

  updateReconcileGap() {
    const draft = this.getReconcileDraft();
    if (!draft) return;
    const mathDisplay = document.getElementById('reconcileMathDisplay');
    const itemsContainer = document.getElementById('reconcileItemsContainer');
    const saveButton = mathDisplay.closest('.modal').querySelector('[data-action="saveReconcileItems"]');
    const dollars = value => (value / 100).toFixed(2);
    const invalid = Boolean(draft.error) || draft.remaining < 0;
    saveButton.disabled = invalid;
    let title, detail, tone;
    if (draft.error) {
      title = 'Check your amounts';
      detail = draft.error;
      tone = 'negative';
    } else if (draft.remaining < 0) {
      title = `Pending items are $${dollars(-draft.remaining)} over the gap`;
      detail = 'Reduce or remove pending items before saving. Nothing has been saved.';
      tone = 'negative';
    } else if (!draft.gap) {
      title = '✓ Balances Match';
      detail = 'No pending charges needed.';
      tone = 'positive';
    } else if (!draft.remaining) {
      title = '✓ Fully Accounted For';
      detail = `You’ve added $${dollars(draft.added)} in pending items.`;
      tone = 'positive';
    } else {
      title = `Need to add $${dollars(draft.remaining)}`;
      detail = `Bank says $${dollars(draft.bankCents)}. App says $${dollars(draft.appCents)}.`;
      tone = 'pending';
    }
    mathDisplay.innerHTML = `
      <div style="font-weight:700; color:var(--accent-${tone}); font-size:1.1rem;">${title}</div>
      <div style="font-size:0.8rem; color:var(--text-muted); margin-top:0.25rem;">${detail}</div>
    `;
    mathDisplay.style.background = tone === 'positive' ? 'rgba(0,255,157,0.1)' : 'var(--bg-base)';
    mathDisplay.style.border = `1px solid var(--accent-${tone})`;
    mathDisplay.style.padding = '1rem';
    mathDisplay.style.borderRadius = 'var(--radius-sm)';
    const hasRows = Boolean(itemsContainer.querySelector('.reconcile-item-amount'));
    itemsContainer.style.display = draft.gap || hasRows ? 'block' : 'none';
  }

  addReconcileItemRow() {
    const list = document.getElementById('reconcileItemsList');
    const draft = this.getReconcileDraft();
    if (!list || !draft || draft.error) return;
    const remainingGap = draft.remaining / 100;

    const row = document.createElement('div');
    row.style.cssText = 'display:flex; gap:0.5rem; margin-bottom:0.5rem; align-items:center;';
    row.innerHTML = `
      <input type="text" class="reconcile-item-desc" placeholder="Description (e.g. McDonalds)" style="flex:2;">
      <input type="number" step="0.01" class="reconcile-item-amount" placeholder="Amount" value="${remainingGap > 0 ? remainingGap.toFixed(2) : ''}" data-ui-input="h7" style="flex:1;">
      <button class="btn btn-sm btn-danger" data-ui-click="h21">✕</button>
    `;
    list.appendChild(row);

    row.querySelector('.reconcile-item-desc').focus();
    this.updateReconcileGap();
  }

  saveReconcileItems() {
    const draft = this.getReconcileDraft();
    if (!draft) return;
    if (draft.error || draft.remaining < 0) {
      this.updateReconcileGap();
      return;
    }

    const sign = draft.gap < 0 ? -1 : 1;
    const rows = [...draft.drafts];
    if (draft.remaining > 0) {
      rows.push({ description: 'Pending Adjustment', cents: draft.remaining });
    }
    if (rows.length) {
      const date = new Date().toISOString().split('T')[0];
      this.state.pendingItems.push(...rows.map((row, i) => ({
        id: `p_${Date.now()}_${i}_${Math.random().toString(36).slice(2, 6)}`,
        account: 'CHECKING',
        date,
        description: row.description,
        amount: sign * row.cents / 100,
        status: 'pending'
      })));
      this.saveState();
      this.showToast(draft.remaining > 0 ? 'Auto-adjusted remaining gap.' : 'Pending items synced perfectly!');
    }
    this.closeModal(true);
    this.refreshCurrentView();
  }

  openVaultModal() {
    this.openModal(`
      <div class="modal-overlay active">
        <div class="modal">
          <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:1rem;">
            <h2 style="font-size:1.2rem; font-weight:700;">Create New Vault</h2>
            <button class="btn btn-sm" data-action="closeModal">Close</button>
          </div>
          <div style="display:flex; flex-direction:column; gap:0.75rem;">
            <div><label class="stat-label">Vault Name</label><input type="text" id="vaultName"></div>
            <div><label class="stat-label">Initial Balance ($)</label><input type="number" step="0.01" id="vaultInitialBalance" value="0"></div>
          </div>
          <div style="display:flex; justify-content:flex-end; gap:0.5rem; margin-top:1.5rem;">
            <button class="btn" data-action="closeModal">Cancel</button>
            <button class="btn btn-primary" data-action="saveVault">Create Vault</button>
          </div>
        </div>
      </div>`);
  }

  saveVault() {
    const name = document.getElementById('vaultName').value.trim();
    const bal = Math.max(0, parseFloat(document.getElementById('vaultInitialBalance').value) || 0);
    if (!name) return;
    if (this.state.vaults.some(v=>v.name.trim().toLowerCase()===name.toLowerCase())) {
      this.showToast('Choose a different name; a vault already uses that name.');return;
    }
    this.state.vaults.push({ id: 'v_'+Date.now()+'_'+Math.random().toString(36).slice(2,9), name, balance: bal, startingBalance: bal });
    this.saveState();
    this.closeModal();
    this.renderTabContent(this.currentTab);
    this.showToast(`Vault "${name}" created`);
  }

  openVaultTransferModal(btn) {
    const vaultId = btn.dataset.vaultId;
    const vault = this.state.vaults.find(v => v.id === vaultId);
    if (!vault) return;
    this.openModal(`
      <div class="modal-overlay active">
        <div class="modal">
          <h2 style="font-size:1.2rem; font-weight:700; margin-bottom:1rem;">Transfer to ${this.escapeHtml(vault.name)}</h2>
          <input type="hidden" id="transferVaultId" value="${this.escapeHtml(vaultId)}">
          <div style="display:flex; flex-direction:column; gap:0.75rem;">
            <div><label class="stat-label">From Account</label>
              <select id="transferFromAccount">
                <option value="CHECKING">Checking</option>
                <option value="SAVINGS">Savings</option>
              </select></div>
            <div><label class="stat-label">Amount ($)</label><input type="number" step="0.01" id="transferAmount"></div>
          </div>
          <div style="display:flex; justify-content:flex-end; gap:0.5rem; margin-top:1.5rem;">
            <button class="btn" data-action="closeModal">Cancel</button>
            <button class="btn btn-primary" data-action="saveVaultTransfer">Confirm</button>
          </div>
        </div>
      </div>`);
  }

  saveVaultTransfer() {
    const vaultId = document.getElementById('transferVaultId')?.value;
    const from = document.getElementById('transferFromAccount')?.value;
    const raw = document.getElementById('transferAmount')?.value;
    const cents=Math.round(Number(raw)*100);
    if (!moneyNumber(raw) || !Number.isSafeInteger(cents) || cents<=0 || Math.abs(Number(raw)*100-cents)>0.000001) {
      this.showToast('Enter a positive amount in dollars and cents.');return;
    }
    const vault = this.state.vaults.find(v => v.id === vaultId);
    if (!vault || !['CHECKING','SAVINGS'].includes(from)) return;
    const previousBalance = Math.round(this.getBalances(from).available*100);
    if (previousBalance<cents) { this.showToast('Not enough available in '+(from==='CHECKING'?'Checking':'Savings')+'.'); return; }
    const now=new Date();
    const date=[now.getFullYear(),String(now.getMonth()+1).padStart(2,'0'),String(now.getDate()).padStart(2,'0')].join('-');
    this.state.transactions.push({
      id: 'tx_'+Date.now()+'_'+Math.random().toString(36).slice(2,9)+'_vault', account: from,
      date, description: 'Transfer to Vault: '+vault.name, vaultId: vault.id, vaultDirection: 'to',
      category: 'Transfers', flow: 'Internal Transfer', locked: true,
      amount: -cents/100, balanceSource:'calculated', status: 'POSTED'
    });
    this.recalculateBalances();
    this.saveState();
    this.closeModal();
    this.refreshCurrentView();
    this.showToast('Transferred '+moneyUSD.format(cents/100)+' to '+vault.name);
  }

  openEditBalanceModal(btn) {
    const acc = btn.dataset.account || 'CHECKING';
    const current = parseFloat(this.state.accounts[acc]?.verifiedBalance) || 0;

    this.openModal(`
      <div class="modal-overlay active">
        <div class="modal" style="max-width:440px;">
          <h2 style="font-size:1.2rem; font-weight:700; margin-bottom:1rem;">⚙️ Starting Balance (${acc})</h2>
          <div style="display:flex; flex-direction:column; gap:0.75rem;">
            <div>
              <label class="stat-label">Current Baseline ($)</label>
              <input type="number" step="0.01" id="editStartingBalance" value="${current.toFixed(2)}">
              <div style="font-size:0.7rem; color:var(--text-dim); margin-top:0.5rem; line-height:1.4;">
                This is the anchor point used to calculate your running balance. If a bank CSV includes a running balance column, the app will snap to the bank's balance starting from the first imported transaction. If your CSV does <strong>not</strong> include a balance, the app will use this starting point and calculate all running balances from there.
              </div>
            </div>
          </div>
          <div style="display:flex; justify-content:flex-end; gap:0.5rem; margin-top:1.5rem;">
            <button class="btn" data-action="closeModal">Cancel</button>
            <button class="btn btn-primary" data-action="saveEditedBalance" data-account="${acc}">Save Baseline</button>
          </div>
        </div>
      </div>`);
  }

  saveEditedBalance(btn) {
    const acc = btn.dataset.account || 'CHECKING';
    const val = parseFloat(document.getElementById('editStartingBalance').value) || 0;

    if (!this.state.accounts[acc]) this.state.accounts[acc] = {};
    this.state.accounts[acc].verifiedBalance = val;
    this.state.accounts[acc].baselineSet = true;

    this.recalculateBalances();
    this.saveState();
    this.closeModal();
    this.renderTabContent(this.currentTab);
    this.showToast(`Starting balance updated for ${acc}`);
  }

  openEditVaultModal(btn) {
    const vault = this.state.vaults.find(v => v.id === btn.dataset.vaultId);
    if (!vault) return;
    this.openModal(`
      <div class="modal-overlay active">
        <div class="modal">
          <h2 style="font-size:1.2rem; font-weight:700; margin-bottom:1rem;">Edit Vault</h2>
          <input type="hidden" id="editVaultId" value="${this.escapeHtml(vault.id)}">
          <div style="display:flex; flex-direction:column; gap:0.75rem;">
            <div><label class="stat-label">Name</label><input type="text" id="editVaultName" value="${this.escapeHtml(vault.name)}"></div>
            <div><label class="stat-label">Balance ($)</label><input type="number" step="0.01" id="editVaultBalance" value="${(parseFloat(vault.balance) || 0).toFixed(2)}"></div>
          </div>
          <div style="display:flex; justify-content:space-between; gap:0.5rem; margin-top:1.5rem;">
            <button class="btn btn-danger btn-sm" data-action="deleteVault">Delete</button>
            <div style="display:flex; gap:0.5rem;">
              <button class="btn" data-action="closeModal">Cancel</button>
              <button class="btn btn-primary" data-action="saveEditedVault">Save</button>
            </div>
          </div>
        </div>
      </div>`);
  }

  saveEditedVault() {
    const id=document.getElementById('editVaultId')?.value;
    const name=document.getElementById('editVaultName')?.value.trim();
    const raw=document.getElementById('editVaultBalance')?.value;
    const cents=Math.round(Number(raw)*100);
    const vault=this.state.vaults.find(v=>v.id===id);
    if(!vault||!name||!moneyNumber(raw)||!Number.isSafeInteger(cents)||cents<0){
      this.showToast('Enter a vault name and a valid nonnegative balance.');return;
    }
    if(this.state.vaults.some(v=>v!==vault&&v.name.trim().toLowerCase()===name.toLowerCase())){
      this.showToast('Choose a different name; a vault already uses that name.');return;
    }
    let activity=0;
    // Convert unambiguous legacy name links before changing the name.
    for(const t of this.state.transactions){
      const link=moneyVaultTransferInfo(t,this.state.vaults);
      if(link?.vault!==vault)continue;
      if (!t.vaultId) { t.vaultId=vault.id; t.vaultDirection=link.direction; }
      if(!t.deletedAt)activity+=link.cents;
    }
    vault.name=name;
    vault.startingBalance=(cents-activity)/100;
    this.recalculateVaultBalances();
    this.saveState();
    this.closeModal();
    this.refreshCurrentView();
  }

  deleteVault() {
    const id = document.getElementById('editVaultId').value;
    if (!confirm('Delete this vault?')) return;
    this.state.vaults = this.state.vaults.filter(v => v.id !== id);
    this.saveState();
    this.closeModal();
    this.renderTabContent(this.currentTab);
  }

  applyMassEdit() {
    const q = document.getElementById('massSearch').value.trim().toLowerCase();
    const matchType = document.getElementById('massMatchType').value;
    const nick = document.getElementById('massNickname').value.trim();
    const cat = document.getElementById('massCategory').value;
    if (!q) { alert('Enter search phrase'); return; }

    const matches = (text) => {
      if (!text) return false;
      const t = text.toLowerCase();
      if (matchType === 'exact') return t === q;
      if (matchType === 'begins') return t.startsWith(q);
      if (matchType === 'ends') return t.endsWith(q);
      return t.includes(q);
    };

    let count = 0;
    this.state.transactions.forEach(t => {
      if (t.deletedAt) return;
      if (matches(t.description) || matches(t.nickname)) {
        if (nick) t.nickname = nick;
        if (cat) { t.category = cat; t.locked = true; }
        count++;
      }
    });
    this.saveState();
    this.closeModal();
    this.renderTabContent(this.currentTab);
    this.showToast(`Updated ${count} transactions`);
  }

  openAddScenarioModal() {
    const typeOpts = `
      <option value="custom">Custom — freeform monthly amount</option>
      <option value="paycheck">Paycheck — adjust a recurring income</option>
      <option value="bill">Bill — adjust a recurring bill</option>
      <option value="loan">Loan — model an additional debt payment</option>
      <option value="recurring">Recurring — add a new recurring item</option>
    `;
    this.openModal(`
      <div class="modal-overlay active">
        <div class="modal" style="max-width:560px;">
          <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:1rem;">
            <h2 style="font-size:1.2rem; font-weight:700;">+ Add Scenario</h2>
            <button class="btn btn-sm" data-action="closeModal">Close</button>
          </div>
          <div style="display:flex; flex-direction:column; gap:0.85rem;">
            <div>
              <label class="stat-label">Scenario Type</label>
              <select id="scenarioTypeInput" data-ui-change="h7">${typeOpts}</select>
            </div>
            <div>
              <label class="stat-label">Name</label>
              <input type="text" id="scenarioNameInput" placeholder="e.g. Raise, Cancel Netflix, New car">
            </div>
            <div id="scenarioTypeFields"></div>
          </div>
          <div style="display:flex; justify-content:flex-end; gap:0.5rem; margin-top:1.5rem;">
            <button class="btn" data-action="closeModal">Cancel</button>
            <button class="btn btn-primary" data-action="saveScenario">Save</button>
          </div>
        </div>
      </div>`);
    this.onScenarioTypeChange();
  }

  updateScenarioPreview() {
    const previewEl = document.getElementById('scenarioImpactPreview');
    if (!previewEl) return; // Not on the custom/recurring form

    const amt = parseFloat(document.getElementById('scenarioAmountInput')?.value) || 0;
    const int = Math.max(1, parseInt(document.getElementById('scenarioInterval')?.value) || 1);
    const freq = document.getElementById('scenarioFreq')?.value || 'months';

    const abs = Math.abs(amt);
    const sign = amt >= 0 ? 1 : -1;
    let monthly = 0;

    if (freq === 'days') monthly = (abs / int) * (365 / 12);
    else if (freq === 'weeks') monthly = (abs / int) * (52 / 12);
    else if (freq === 'months') monthly = abs / int;
    else if (freq === 'years') monthly = abs / (12 * int);
    else monthly = abs;

    const finalMonthly = sign * monthly;
    const formatted = Math.abs(finalMonthly).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
    const color = finalMonthly >= 0 ? 'var(--accent-positive)' : 'var(--accent-negative)';
    const prefix = finalMonthly >= 0 ? '+' : '-';

    previewEl.innerHTML = `Monthly Impact: <strong style="color:${color};">${prefix}$${formatted} / mo</strong>`;
  }

  onScenarioTypeChange() {
    const type = document.getElementById('scenarioTypeInput')?.value || 'custom';
    const el = document.getElementById('scenarioTypeFields');
    if (!el) return;

    if (type === 'custom' || type === 'recurring') {
      el.innerHTML = `
      <div>
        <label class="stat-label">Amount ($) per occurrence</label>
        <input type="number" step="0.01" id="scenarioAmountInput" value="0" data-ui-input="h8">
        <div style="font-size:0.7rem; color:var(--text-dim); margin-top:0.4rem;">
          Positive for income, negative for expense.
        </div>
      </div>
      <div style="display:grid; grid-template-columns:1fr 1fr; gap:0.5rem; margin-top:0.5rem;">
        <div>
          <label class="stat-label">Every</label>
          <input type="number" id="scenarioInterval" value="1" min="1" data-ui-input="h8">
        </div>
        <div>
          <label class="stat-label">Unit</label>
          <select id="scenarioFreq" data-ui-change="h8">
            <option value="days">Day(s)</option>
            <option value="weeks">Week(s)</option>
            <option value="months" selected>Month(s)</option>
            <option value="years">Year(s)</option>
          </select>
        </div>
      </div>
      
      <!-- THIS IS THE NEW PREVIEW ELEMENT -->
      <div id="scenarioImpactPreview" style="margin-top:1rem; padding:0.75rem; background:var(--bg-base); border:1px dashed var(--border-subtle); border-radius:var(--radius-sm); font-size:0.85rem; text-align:center;">
        Monthly Impact: <strong style="color:var(--text-muted);">$0.00 / mo</strong>
      </div>
    `;
      this.addScenarioForecastStart(el, false);
      this.updateScenarioPreview();
      return;
    }

    if (type === 'paycheck') {
      const groups = this.getRecurringGroups(['Income']);
      if (!groups.length) {
        el.innerHTML = `<div style="color:var(--text-muted); font-size:0.85rem; padding:0.5rem 0;">
        No recurring income items found. Add one on the Calendar tab first.
      </div>`;
        return;
      }
      el.innerHTML = `
      <div>
        <label class="stat-label">Recurring Income</label>
        <select id="scenarioGroupInput">
          ${groups.map(g => `<option value="${this.escapeHtml(g.groupId)}">${this.escapeHtml(g.description)} — $${Math.abs(g.amount).toFixed(2)}</option>`).join('')}
        </select>
      </div>
      <div style="margin-top:0.5rem;">
        <label class="stat-label">New Amount ($)</label>
        <input type="number" step="0.01" id="scenarioNewAmountInput" value="${Math.abs(groups[0].amount).toFixed(2)}">
      </div>
      <div style="font-size:0.7rem; color:var(--text-dim); margin-top:0.4rem;">
        The projection will use the new amount instead of the original for this income.
      </div>`;
      return;
    }

    if (type === 'bill') {
      const groups = this.getRecurringGroups(['Bills and Utilities', 'Subscriptions']);
      if (!groups.length) {
        el.innerHTML = `<div style="color:var(--text-muted); font-size:0.85rem; padding:0.5rem 0;">
        No recurring bills found. Add one on the Calendar tab first.
      </div>`;
        return;
      }
      el.innerHTML = `
      <div>
        <label class="stat-label">Recurring Bill</label>
        <select id="scenarioGroupInput">
          ${groups.map(g => `<option value="${this.escapeHtml(g.groupId)}">${this.escapeHtml(g.description)} — $${Math.abs(g.amount).toFixed(2)} (${this.escapeHtml(g.category)})</option>`).join('')}
        </select>
      </div>
      <div style="margin-top:0.5rem;">
        <label class="stat-label">New Amount ($)</label>
        <input type="number" step="0.01" id="scenarioNewAmountInput" value="${Math.abs(groups[0].amount).toFixed(2)}">
      </div>
      <div style="font-size:0.7rem; color:var(--text-dim); margin-top:0.4rem;">
        Only the projection changes — the original bill on the Calendar stays the same.
      </div>`;
      return;
    }

    if (type === 'loan') {
      const loans = this.state.loans || [];
      if (!loans.length) {
        el.innerHTML = `<div style="color:var(--text-muted); font-size:0.85rem; padding:0.5rem 0;">
        No loans found. Add one on the Debts tab first.
      </div>`;
        return;
      }
      const l = loans[0];
      const term = l.term || l.termYears || 30;
      const termUnit = l.termUnit || 'years';
      el.innerHTML = `
      <div>
        <label class="stat-label">Loan</label>
        <select id="scenarioLoanInput" data-ui-change="h9">
          ${loans.map(x => `<option value="${this.escapeHtml(x.id)}">${this.escapeHtml(x.name)} — $${(parseFloat(x.balance) || 0).toFixed(2)}</option>`).join('')}
        </select>
      </div>
      <div style="margin-top:0.5rem;">
        <label class="stat-label">Balance ($)</label>
        <input type="number" step="0.01" id="scenarioLoanBalance" value="${(parseFloat(l.balance) || 0).toFixed(2)}">
      </div>
      <div style="display:grid; grid-template-columns:2fr 1fr; gap:0.5rem; margin-top:0.5rem;">
        <div>
          <label class="stat-label">Term</label>
          <input type="number" id="scenarioLoanTerm" value="${term}">
        </div>
        <div>
          <label class="stat-label">Unit</label>
          <select id="scenarioLoanTermUnit">
            <option value="years" ${termUnit === 'years' ? 'selected' : ''}>Years</option>
            <option value="months" ${termUnit === 'months' ? 'selected' : ''}>Months</option>
          </select>
        </div>
      </div>
      <div style="margin-top:0.5rem;">
        <label class="stat-label">Rate (%)</label>
        <input type="number" step="0.01" id="scenarioLoanRate" value="${l.rate}">
      </div>
      <div style="font-size:0.7rem; color:var(--text-dim); margin-top:0.4rem;">
        The monthly principal &amp; interest payment is subtracted as an expense in the projection.
      </div>`;
      this.addScenarioForecastStart(el, true);
      return;
    }
  }

  addScenarioForecastStart(el, loan) {
    const label=document.createElement('label');
    label.className='mp-field';
    label.style.marginTop='.65rem';
    const title=document.createElement('span');
    title.textContent=loan?'First date of additional payment (optional)':'First date on Checking graph (optional)';
    const input=document.createElement('input');
    input.type='date';
    input.id='scenarioForecastStart';
    const note=document.createElement('span');
    note.textContent=loan?'Leave blank for monthly estimates only. Adding a date adds this payment on top of any bills already scheduled.':'Leave blank for monthly estimates only. Adding a date applies this scenario to Checking on its chosen schedule.';
    label.append(title,input,note);
    el.append(label);
  }

  onScenarioLoanChange() {
    const id = document.getElementById('scenarioLoanInput')?.value;
    const l = (this.state.loans || []).find(x => x.id === id);
    if (!l) return;
    const balEl = document.getElementById('scenarioLoanBalance');
    const rateEl = document.getElementById('scenarioLoanRate');
    const termEl = document.getElementById('scenarioLoanTerm');
    const termUnitEl = document.getElementById('scenarioLoanTermUnit');

    if (balEl) balEl.value = (parseFloat(l.balance) || 0).toFixed(2);
    if (rateEl) rateEl.value = l.rate;
    if (termEl) termEl.value = l.term || l.termYears || 30;
    if (termUnitEl) termUnitEl.value = l.termUnit || 'years';
  }

  saveScenario() {
    const type = document.getElementById('scenarioTypeInput').value;
    const rawName = document.getElementById('scenarioNameInput').value.trim();
    const scenario = {
      id: `sc_${Date.now()}`,
      type,
      name: rawName || 'Unnamed Scenario',
      active: true,
      amount: 0,
      frequency: null,
      groupId: null,
      loanId: null,
      loanOverrides: null
    };

    if (type === 'custom' || type === 'recurring') {
      const amt = parseFloat(document.getElementById('scenarioAmountInput')?.value);
      if (isNaN(amt)) { alert('Enter a valid amount.'); return; }
      scenario.amount = amt;
      scenario.frequency = {
        interval: Math.max(1, parseInt(document.getElementById('scenarioInterval')?.value) || 1),
        freq: document.getElementById('scenarioFreq')?.value || 'months'
      };
      if (!rawName) {
        scenario.name = type === 'recurring' ? 'New recurring item' : 'Custom scenario';
      }
    } else if (type === 'paycheck' || type === 'bill') {
      const groupId = document.getElementById('scenarioGroupInput')?.value;
      if (!groupId) { alert('Select a recurring item.'); return; }
      const amt = parseFloat(document.getElementById('scenarioNewAmountInput')?.value);
      if (isNaN(amt)) { alert('Enter a new amount.'); return; }
      const info = this.getRecurringGroupInfo(groupId);
      scenario.groupId = groupId;
      scenario.amount = Math.abs(amt);
      if (!rawName) {
        scenario.name = `${type === 'paycheck' ? 'Paycheck' : 'Bill'}: ${info ? info.description : 'adjustment'}`;
      }
    } else if (type === 'loan') {
      const loanId = document.getElementById('scenarioLoanInput')?.value;
      if (!loanId) { alert('Select a loan.'); return; }
      const loan = (this.state.loans || []).find(l => l.id === loanId);
      scenario.loanId = loanId;
      scenario.loanOverrides = {
        balance: parseFloat(document.getElementById('scenarioLoanBalance').value) || 0,
        rate: parseFloat(document.getElementById('scenarioLoanRate').value) || 0,
        term: parseFloat(document.getElementById('scenarioLoanTerm').value) || 30,
        termUnit: document.getElementById('scenarioLoanTermUnit').value
      };
      const months = scenario.loanOverrides.termUnit === 'years' ? scenario.loanOverrides.term * 12 : scenario.loanOverrides.term;
      const pi = this.calculatePI(scenario.loanOverrides.balance, scenario.loanOverrides.rate, months);
      scenario.amount = -pi;
      if (!rawName) scenario.name = `Loan: ${loan ? loan.name : 'Hypothetical'}`;
    }

    scenario.forecastStart = document.getElementById('scenarioForecastStart')?.value || '';
    this.state.scenarios.push(scenario);
    this.saveState();
    this.closeModal();
    document.getElementById('moneyPlanner')?.refreshScenarioView?.();
    this.showToast('Scenario added');
  }

  openEditScenarioModal(btn) {
    const s = this.state.scenarios.find(x => x.id === btn.dataset.scenarioId);
    if (!s) return;
    const type = s.type || 'custom';
    const typeOpts = `
      <option value="custom" ${type === 'custom' ? 'selected' : ''}>Custom — freeform monthly amount</option>
      <option value="paycheck" ${type === 'paycheck' ? 'selected' : ''}>Paycheck — adjust a recurring income</option>
      <option value="bill" ${type === 'bill' ? 'selected' : ''}>Bill — adjust a recurring bill</option>
      <option value="loan" ${type === 'loan' ? 'selected' : ''}>Loan — model an additional debt payment</option>
      <option value="recurring" ${type === 'recurring' ? 'selected' : ''}>Recurring — add a new recurring item</option>
    `;
    this.openModal(`
      <div class="modal-overlay active">
        <div class="modal" style="max-width:560px;">
          <h2 style="font-size:1.2rem; font-weight:700; margin-bottom:1rem;">Edit Scenario</h2>
          <input type="hidden" id="editScenarioId" value="${this.escapeHtml(s.id)}">
          <div style="display:flex; flex-direction:column; gap:0.85rem;">
            <div>
              <label class="stat-label">Scenario Type</label>
              <select id="scenarioTypeInput" data-ui-change="h7">${typeOpts}</select>
            </div>
            <div>
              <label class="stat-label">Name</label>
              <input type="text" id="scenarioNameInput" value="${this.escapeHtml(s.name)}">
            </div>
            <div id="scenarioTypeFields"></div>
          </div>
          <div style="display:flex; justify-content:space-between; gap:0.5rem; margin-top:1.5rem;">
            <button class="btn btn-danger btn-sm" data-action="deleteScenario">Delete</button>
            <div style="display:flex; gap:0.5rem;">
              <button class="btn" data-action="closeModal">Cancel</button>
              <button class="btn btn-primary" data-action="saveEditedScenario">Save</button>
            </div>
          </div>
        </div>
      </div>`);
    this.onScenarioTypeChange();
    this.prefillScenarioEdit(s);
  }

  prefillScenarioEdit(s) {
    const start=document.getElementById('scenarioForecastStart');
    if(start)start.value=s.forecastStart||'';
    const type = s.type || 'custom';
    if (type === 'custom' || type === 'recurring') {
      const el = document.getElementById('scenarioAmountInput');
      if (el) el.value = (parseFloat(s.amount) || 0).toFixed(2);
      if (s.frequency) {
        const intEl = document.getElementById('scenarioInterval');
        const freqEl = document.getElementById('scenarioFreq');
        if (intEl) intEl.value = s.frequency.interval || 1;
        if (freqEl) freqEl.value = s.frequency.freq || 'months';
      }
      this.updateScenarioPreview();
      return;
    }
    if (type === 'paycheck' || type === 'bill') {
      const sel = document.getElementById('scenarioGroupInput');
      if (sel && s.groupId) sel.value = s.groupId;
      const amtEl = document.getElementById('scenarioNewAmountInput');
      if (amtEl) amtEl.value = Math.abs(parseFloat(s.amount) || 0).toFixed(2);
      return;
    }
    if (type === 'loan') {
      const sel = document.getElementById('scenarioLoanInput');
      if (sel && s.loanId) {
        sel.value = s.loanId;
        this.onScenarioLoanChange();
      }
      const ov = s.loanOverrides || {};
      if (ov.balance != null) {
        const el = document.getElementById('scenarioLoanBalance');
        if (el) el.value = parseFloat(ov.balance).toFixed(2);
      }
      if (ov.rate != null) {
        const el = document.getElementById('scenarioLoanRate');
        if (el) el.value = ov.rate;
      }
      if (ov.term != null) {
        const el = document.getElementById('scenarioLoanTerm');
        if (el) el.value = ov.term;
      }
      if (ov.termUnit != null) {
        const el = document.getElementById('scenarioLoanTermUnit');
        if (el) el.value = ov.termUnit;
      }
    }
  }

  saveEditedScenario() {
    const id = document.getElementById('editScenarioId').value;
    const sc = this.state.scenarios.find(s => s.id === id);
    if (!sc) return;

    const type = document.getElementById('scenarioTypeInput').value;
    const rawName = document.getElementById('scenarioNameInput').value.trim();

    const next = {...sc};
    next.type = type;
    next.frequency = null;
    next.groupId = null;
    next.loanId = null;
    next.loanOverrides = null;

    if (type === 'custom' || type === 'recurring') {
      const amt = parseFloat(document.getElementById('scenarioAmountInput')?.value);
      if (isNaN(amt)) { alert('Enter a valid amount.'); return; }
      next.amount = amt;
      next.frequency = {
        interval: Math.max(1, parseInt(document.getElementById('scenarioInterval')?.value) || 1),
        freq: document.getElementById('scenarioFreq')?.value || 'months'
      };
    } else if (type === 'paycheck' || type === 'bill') {
      const groupId = document.getElementById('scenarioGroupInput')?.value;
      if (!groupId) { alert('Select a recurring item.'); return; }
      const amt = parseFloat(document.getElementById('scenarioNewAmountInput')?.value);
      if (isNaN(amt)) { alert('Enter a new amount.'); return; }
      next.groupId = groupId;
      next.amount = Math.abs(amt);
    } else if (type === 'loan') {
      const loanId = document.getElementById('scenarioLoanInput')?.value;
      if (!loanId) { alert('Select a loan.'); return; }
      next.loanId = loanId;
      next.loanOverrides = {
        balance: parseFloat(document.getElementById('scenarioLoanBalance').value) || 0,
        rate: parseFloat(document.getElementById('scenarioLoanRate').value) || 0,
        term: parseFloat(document.getElementById('scenarioLoanTerm').value) || 30,
        termUnit: document.getElementById('scenarioLoanTermUnit').value
      };
      const months = next.loanOverrides.termUnit === 'years' ? next.loanOverrides.term * 12 : next.loanOverrides.term;
      next.amount = -this.calculatePI(next.loanOverrides.balance, next.loanOverrides.rate, months);
    }

    if (rawName) next.name = rawName;
    next.forecastStart = document.getElementById('scenarioForecastStart')?.value || '';
    Object.assign(sc,next);
    this.saveState();
    this.closeModal();
    document.getElementById('moneyPlanner')?.refreshScenarioView?.();
    this.showToast('Scenario updated');
  }

  deleteScenario() {
    const id = document.getElementById('editScenarioId').value;
    if (!confirm('Delete this scenario?')) return;
    this.state.scenarios = this.state.scenarios.filter(s => s.id !== id);
    this.saveState();
    this.closeModal();
    document.getElementById('moneyPlanner')?.refreshScenarioView?.();
  }

  /* ============================================================
   RECURRING ITEMS — Add / List / Edit / Delete
   ============================================================ */

  openRecurringModal() {
    this._showRecurringForm(null);
  }

  openEditRecurringModal(btn) {
    const groupId = btn.dataset.groupId;
    const items = this.state.transactions.filter(t => t.status === 'estimated' && t.groupId === groupId);
    if (!items.length) { this.showToast('Recurring item not found'); return; }

    const first = items[0];
    const cfg = first.ruleConfig || { interval: 1, freq: 'months' };
    const endType = cfg.endType || (cfg.count != null ? 'count' : 'forever');
    const endVal = cfg.endVal != null ? cfg.endVal : cfg.count;

    this._showRecurringForm({
      groupId,
      description: first.description,
      account: first.account,
      category: first.category,
      amount: this.getRecurringDefaultAmount(first),
      startDate: cfg.startDate || first.date,
      interval: cfg.interval || 1,
      freq: cfg.freq || 'months',
      endType,
      count: endVal || 12,
      reminderDays: cfg.reminderDays || 0
    });
  }

  _showRecurringForm(existing, isNewPrefill = false) {
    const isEdit = !!existing && !isNewPrefill;
    const v = existing || {
      groupId: null,
      description: '',
      account: 'CHECKING',
      category: 'Bills and Utilities',
      amount: '',
      startDate: new Date().toISOString().split('T')[0],
      interval: 1,
      freq: 'months',
      endType: 'count',
      count: 12,
      reminderDays: 3
    };

    const catOpts = CATEGORIES.map(c =>
      `<option value="${c}" ${v.category === c ? 'selected' : ''}>${c}</option>`
    ).join('');

    const hasReminder = v.reminderDays > 0;
    const {raw, active, byDebt} = MoneyDebtLinks.model(this.state);
    const linked = raw.find(link => link.groupId === v.groupId);
    const candidateDebts = [...byDebt.values()].filter(debt =>
      !active.some(link => link.loanId === debt.id && link.groupId !== v.groupId));

    this.openModal(`
    <div class="modal-overlay active">
      <div class="modal">
        <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:1rem;">
          <h2 style="font-size:1.2rem; font-weight:700;">${isEdit ? '✏️ Edit Recurring Item' : 'Add Recurring Item'}</h2>
          <button class="btn btn-sm" data-action="closeModal">Close</button>
        </div>
        <input type="hidden" id="recGroupId" value="${v.groupId || ''}">
        <div style="display:flex; flex-direction:column; gap:0.75rem;">
          <div><label class="stat-label">Description</label><input type="text" id="recDesc" value="${this.escapeHtml(v.description)}"></div>
          <div><label class="stat-label">Account</label><select id="recAccount" data-ui-change="h13">
            <option value="CHECKING" ${v.account === 'CHECKING' ? 'selected' : ''}>Checking</option>
            <option value="SAVINGS" ${v.account === 'SAVINGS' ? 'selected' : ''}>Savings</option>
          </select></div>
          <div><label class="stat-label">Category</label><select id="recCategory" data-ui-change="h12">${catOpts}</select></div>
          
          <div>
            <label class="stat-label" for="recAmount">Amount ($)</label>
            <div style="display:flex; gap:0.5rem; align-items:center;">
              <input type="number" min="0" step="0.01" inputmode="decimal" id="recAmount" data-ui-change="h12" aria-describedby="recAmountDirection" value="${v.amount === '' ? '' : Math.abs(Number(v.amount)).toFixed(2)}" style="flex:1; min-width:0;">
              <button class="btn btn-sm" data-ui-click="h23" style="border-color:var(--accent-primary); color:var(--accent-primary);" title="Fill the amount using up to 3 recent transactions that match the description">Use average</button>
            </div>
            <small id="recAmountDirection" aria-live="polite" style="display:block; color:var(--text-muted); margin-top:.35rem;">${this.recurringDirectionLabel(v.category, v.category === 'Transfers' && Number(v.amount) > 0)}</small>
          </div>
          <div id="recTransferDirectionField" ${v.category === 'Transfers' ? '' : 'hidden'}>
            <label class="stat-label" for="recTransferDirection">Transfer direction for this account</label>
            <select id="recTransferDirection" data-ui-change="h12">
              <option value="out">Money out</option>
              <option value="in" ${v.category === 'Transfers' && Number(v.amount) > 0 ? 'selected' : ''}>Money in</option>
            </select>
          </div>

          <div><label class="stat-label">Start Date</label><input type="date" id="recStart" value="${v.startDate}"></div>
          <div style="display:grid; grid-template-columns:1fr 1fr; gap:0.5rem;">
            <div><label class="stat-label">Interval</label><input type="number" id="recInterval" value="${v.interval}" min="1"></div>
            <div><label class="stat-label">Frequency</label><select id="recFreq" data-ui-change="h13">
              <option value="days" ${v.freq === 'days' ? 'selected' : ''}>Days</option>
              <option value="weeks" ${v.freq === 'weeks' ? 'selected' : ''}>Weeks</option>
              <option value="months" ${v.freq === 'months' ? 'selected' : ''}>Months</option>
              <option value="years" ${v.freq === 'years' ? 'selected' : ''}>Years</option>
            </select></div>
          </div>

          ${candidateDebts.length ? `
            <details id="recLoanBreakdown" ${linked ? 'open' : ''} style="padding:.65rem; border:1px solid var(--border-subtle); border-radius:var(--radius-sm);">
              <summary>Loan payment breakdown</summary>
              <label class="stat-label" for="recLinkedLoan">Link a saved debt (optional)</label>
              <select id="recLinkedLoan" data-ui-change="h13">
                <option value="">No linked debt</option>
                ${candidateDebts.map(debt => `<option value="${this.escapeHtml(debt.id)}" ${linked?.loanId === debt.id ? 'selected' : ''}>${this.escapeHtml(MoneyDebtLinks.label(debt))}</option>`).join('')}
              </select>
              <p style="color:var(--text-muted); font-size:.75rem; margin-top:.4rem;">Enter the full bank debit above, including any fee or escrow.</p>
              <p id="recLoanAmounts" role="status" style="color:var(--text-main); font-size:.8rem; margin-top:.25rem;"></p>
            </details>` : ''}
          <!-- NEW REMINDER TOGGLE -->
          <div style="background:var(--bg-base); padding:0.75rem; border-radius:var(--radius-sm); border:1px solid var(--border-subtle); margin-top:0.5rem;">
            <div style="display:flex; justify-content:space-between; align-items:center;">
              <label class="stat-label" style="margin:0; cursor:pointer;" for="recReminderToggle">Enable Reminder</label>
              <input type="checkbox" id="recReminderToggle" ${hasReminder ? 'checked' : ''} data-ui-change="h10" style="width:20px; height:20px; cursor:pointer;">
            </div>
            <div id="recReminderDaysWrapper" style="display:${hasReminder ? 'block' : 'none'}; margin-top:0.5rem;">
              <label class="stat-label">Remind me how many days before?</label>
              <input type="number" id="recReminderDays" value="${v.reminderDays || 3}" min="1" max="30">
            </div>
          </div>

          <div style="margin-top:0.5rem;">
            <label class="stat-label">End</label>
            <select id="recEndType" data-ui-change="h11">
              <option value="count" ${v.endType === 'count' ? 'selected' : ''}>After N occurrences</option>
              <option value="forever" ${v.endType === 'forever' ? 'selected' : ''}>Runs forever (32 mo cap)</option>
            </select>
          </div>
          <div id="recCountWrapper" style="display:${v.endType === 'count' ? 'block' : 'none'};">
            <label class="stat-label">Number of Occurrences</label>
            <input type="number" id="recCount" value="${v.count}" min="1" max="200">
          </div>
        </div>
        <div style="display:flex; justify-content:${isEdit ? 'space-between' : 'flex-end'}; gap:0.5rem; margin-top:1.5rem;">
          ${isEdit ? `<button class="btn btn-danger btn-sm" data-action="deleteRecurringFromEdit">Delete</button>` : ''}
          <div style="display:flex; gap:0.5rem;">
            <button class="btn" data-action="closeModal">Cancel</button>
            <button class="btn btn-primary" data-action="saveRecurringForm">${isEdit ? 'Save Changes' : 'Add'}</button>
          </div>
        </div>
      </div>
    </div>`);
    this.updateRecurringLoanBreakdown();
  }

  updateRecurringLoanBreakdown() {
    const panel = document.getElementById('recLoanBreakdown');
    if (!panel) return;
    const cat = document.getElementById('recCategory').value;
    const eligible = document.getElementById('recAccount').value === 'CHECKING' && !['Income', 'Transfers'].includes(cat)
      && document.getElementById('recFreq').value === 'months' && Number(document.getElementById('recInterval').value) === 1;
    panel.hidden = !eligible;
    const select = document.getElementById('recLinkedLoan');
    const debt = MoneyDebtLinks.debts(this.state).get(select.value);
    const next = document.getElementById('recLoanAmounts');
    const amount = document.getElementById('recAmount').valueAsNumber;
    if (!debt || !Number.isFinite(amount)) { next.textContent = ''; return; }
    const total = Math.abs(amount);
    if (!debt.modelsPayoff) {
      next.textContent = moneyUSD.format(total) + ' from Checking · ' + (debt.kind === 'card'
        ? 'card payoff estimated separately' : 'includes escrow; no final payment estimated');
      return;
    }
    const fee = this.getLoanPaymentFee(debt.record);
    next.textContent = moneyUSD.format(total) + ' from Checking · ' + moneyUSD.format(fee)
      + ' fee · ' + moneyUSD.format(Math.max(0, total - fee)) + ' toward principal and interest';
  }

  toggleReminderInput() {
    const isChecked = document.getElementById('recReminderToggle')?.checked;
    const wrapper = document.getElementById('recReminderDaysWrapper');
    if (wrapper) wrapper.style.display = isChecked ? 'block' : 'none';
  }

  recurringDirectionLabel(category, transferIn) {
    if (category === 'Income') return 'Money in · Income';
    if (category === 'Transfers') return transferIn ? 'Money in · Transfer' : 'Money out · Transfer';
    return 'Money out · Expense';
  }

  syncRecurringAmountDirection() {
    const input = document.getElementById('recAmount');
    if (!input) return;
    const category = document.getElementById('recCategory').value;
    if (input.valueAsNumber < 0) input.value = Math.abs(input.valueAsNumber).toFixed(2);
    document.getElementById('recTransferDirectionField').hidden = category !== 'Transfers';
    document.getElementById('recAmountDirection').textContent = this.recurringDirectionLabel(
      category, document.getElementById('recTransferDirection').value === 'in');
    this.updateRecurringLoanBreakdown();
  }

  guessRecurringAmount() {
    const desc = document.getElementById('recDesc')?.value.trim();
    if (!desc) {
      this.showToast('Enter a description first to find matching transactions.');
      return;
    }

    // Look at the last 3 posted transactions with this description
    const pastTxs = this.state.transactions
      .filter(t => t.status !== 'estimated' && !t.deletedAt && t.description.toLowerCase().includes(desc.toLowerCase()))
      .sort((a, b) => new Date(b.date) - new Date(a.date))
      .slice(0, 3);

    if (pastTxs.length === 0) {
      this.showToast('No matching transactions to average.');
      return;
    }

    const sum = pastTxs.reduce((acc, t) => acc + Math.abs(parseFloat(t.amount) || 0), 0);
    const avg = sum / pastTxs.length;

    const amtEl = document.getElementById('recAmount');
    if (amtEl) amtEl.value = avg.toFixed(2);

    this.updateRecurringLoanBreakdown();
    this.showToast(`Filled from ${pastTxs.length} matching ${pastTxs.length === 1 ? 'transaction' : 'transactions'}. Save to apply.`);
  }

  toggleAmountSign(inputId) {
    const el = document.getElementById(inputId);
    if (!el) return;

    let val = parseFloat(el.value) || 0;
    el.value = (-val).toFixed(2);
  }

  onRecurringEndTypeChange() {
    const type = document.getElementById('recEndType')?.value;
    const wrapper = document.getElementById('recCountWrapper');
    if (wrapper) wrapper.style.display = type === 'count' ? 'block' : 'none';
  }

  openManageRecurringModal() {
    const groups = this.getRecurringGroups(null);

    const rows = groups.map(g => {
      const cfg = g.ruleConfig || { interval: 1, freq: 'months' };
      const int = Math.max(1, cfg.interval || 1);
      const freq = cfg.freq || 'months';
      const endType = cfg.endType || (cfg.count != null ? 'count' : 'forever');
      const endVal = cfg.endVal != null ? cfg.endVal : cfg.count;

      const freqWord = freq.slice(0, -1);
      const freqLabel = int === 1 ? `Every ${freqWord}` : `Every ${int} ${freqWord}s`;
      const endLabel = endType === 'forever' ? 'Runs forever (32 mo cap)' : `Ends after ${endVal || '?'}`;

      const catColors = CATEGORY_COLORS[g.category] || CATEGORY_COLORS['Miscellaneous'];
      const amtColor = g.amount >= 0 ? 'var(--accent-positive)' : 'var(--accent-negative)';

      return `
      <div style="display:flex; justify-content:space-between; align-items:center; background:var(--bg-base); padding:0.75rem 0.9rem; border-radius:var(--radius-sm); border:1px solid var(--border-subtle); margin-bottom:0.5rem; gap:0.5rem;">
        <div style="min-width:0; flex:1;">
          <div style="font-weight:600; font-size:0.9rem; white-space:nowrap; overflow:hidden; text-overflow:ellipsis;">${this.escapeHtml(g.description)}</div>
          <div style="font-size:0.7rem; color:var(--text-dim); margin-top:3px;">
            <span class="badge" style="font-size:0.6rem; background:${catColors.bg}; color:${catColors.color}; border:1px solid ${catColors.border};">${this.escapeHtml(g.category)}</span>
            <span style="margin-left:6px;">${freqLabel} · ${endLabel}</span>
          </div>
        </div>
        <div style="display:flex; align-items:center; gap:0.4rem; flex-shrink:0;">
          <span class="mono" style="font-size:0.85rem; font-weight:700; color:${amtColor};">$${Math.abs(g.amount).toFixed(2)}</span>
          <button class="btn btn-sm" data-action="openEditRecurringModal" data-group-id="${this.escapeHtml(g.groupId)}" title="Edit">✏️</button>
          <button class="btn btn-sm btn-danger" data-action="deleteRecurringGroup" data-group-id="${this.escapeHtml(g.groupId)}" title="Delete">🗑</button>
        </div>
      </div>`;
    }).join('');

    this.openModal(`
    <div class="modal-overlay active">
      <div class="modal" style="max-width:720px;">
        <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:1rem;">
          <h2 style="font-size:1.2rem; font-weight:700;">🔄 Recurring Transactions</h2>
          <button class="btn btn-sm" data-action="closeModal">Close</button>
        </div>
        <div style="font-size:0.75rem; color:var(--text-muted); margin-bottom:1rem; padding:0.6rem 0.85rem; background:rgba(0,229,255,0.05); border:1px solid rgba(0,229,255,0.2); border-radius:var(--radius-sm); line-height:1.5;">
          Recurring items appear on the Calendar tab and feed the Forecaster's projection.
          Edit any item to change its amount, frequency, or end date.
        </div>
        ${groups.length === 0
        ? '<div style="color:var(--text-muted); text-align:center; padding:2rem 0; font-size:0.9rem;">No recurring items yet.<br><span style="font-size:0.75rem;">Click "+ Add Recurring" below to create one.</span></div>'
        : rows}
        <div style="display:flex; justify-content:flex-end; gap:0.5rem; margin-top:1rem;">
          <button class="btn btn-primary btn-sm" data-action="openRecurringModal">+ Add New</button>
        </div>
      </div>
    </div>`);
  }

  saveRecurringForm() {
    const groupId = document.getElementById('recGroupId')?.value || null;
    const desc = document.getElementById('recDesc').value.trim();
    const acc = document.getElementById('recAccount').value;
    const cat = document.getElementById('recCategory').value;
    const entered = parseFloat(document.getElementById('recAmount').value);
    const moneyIn = cat === 'Income' || (cat === 'Transfers' && document.getElementById('recTransferDirection')?.value === 'in');
    const signed = amount => moneyIn ? Math.abs(amount) : -Math.abs(amount);
    const amt = signed(entered);
    const start = document.getElementById('recStart').value;
    const interval = Math.max(1, parseInt(document.getElementById('recInterval').value) || 1);
    const freq = document.getElementById('recFreq').value;
    const endType = document.getElementById('recEndType')?.value || 'count';
    const hasReminder = document.getElementById('recReminderToggle')?.checked;
    const reminderDays = hasReminder ? (parseInt(document.getElementById('recReminderDays')?.value) || 3) : 0;
    const rawCount = parseInt(document.getElementById('recCount')?.value) || 12;
    const count = Math.min(rawCount, 200);

    if (!desc || !Number.isFinite(amt) || !start) {
      alert('Please fill in description, amount, and start date.');
      return;
    }

    const isEdit = !!groupId;
    const finalGroupId = groupId || `rec_${Date.now()}`;
    this.updateRecurringLoanBreakdown();
    const linkField = document.getElementById('recLinkedLoan');
    const linkEligible = MoneyDebtLinks.isMonthlyExpense({account:acc,category:cat,amount:amt,freq,interval});
    const loanId = linkEligible ? linkField?.value : '';
    const {raw:links,active,byDebt} = MoneyDebtLinks.model(this.state);
    if (loanId) {
      const debt = byDebt.get(loanId);
      if (!debt || active.some(l => l.loanId === loanId && l.groupId !== finalGroupId)) {
        this.showToast('Choose an available saved debt.');
        return;
      }
      if (debt.modelsPayoff && Math.round(Math.abs(amt) * 100) <= Math.round(this.getLoanPaymentFee(debt.record) * 100)) {
        this.showToast('Enter the full payment, including the fee. It must be more than the fee.');
        return;
      }
    }
    if (linkField || !linkEligible) {
      const others = links.filter(l => l.groupId !== finalGroupId && (!loanId || l.loanId !== loanId));
      if (loanId) others.push({loanId, groupId: finalGroupId});
      this.state.planningLoanLinks = others;
    }

    const ruleConfig = endType === 'forever'
      ? { interval, freq, endType: 'forever', maxMonths: 32, reminderDays }
      : { interval, freq, endType: 'count', endVal: count, count, maxMonths: 32, reminderDays };

    if (isEdit) {
      const previous = this.state.transactions.find(t => t.status === 'estimated' && t.groupId === finalGroupId)?.ruleConfig;
      for (const key of ['amountOverrides', 'paycheckOverrides', 'skippedDates', 'dismissedDates']) {
        if (previous?.[key]) ruleConfig[key] = previous[key];
      }
      if (ruleConfig.amountOverrides) {
        ruleConfig.amountOverrides = Object.fromEntries(Object.entries(ruleConfig.amountOverrides)
          .map(([date, amount]) => [date, Number.isFinite(amount) ? signed(amount) : amount]));
      }
      this.state.transactions = this.state.transactions.filter(
        t => !(t.status === 'estimated' && t.groupId === finalGroupId)
      );
    }

    this.state.transactions.push({
      id: `est_${Date.now()}_0`,
      groupId: finalGroupId,
      isTemplate: true,
      account: acc,
      date: start,
      description: desc,
      category: cat,
      flow: CATEGORY_FLOW_MAP[cat] || 'Flexible Spending',
      amount: amt,
      status: 'estimated',
      ruleConfig
    });

    this.expandRecurringTemplates();
    this.saveState();
    this.refreshCurrentView();

    if (isEdit) {
      this.openManageRecurringModal();
      this.showToast('Recurring item updated');
    } else {
      this.closeModal();
      this.showToast('Recurring item added');
    }
  }

  deleteRecurringGroup(btn) {
    const groupId = btn.dataset.groupId;
    if (!groupId) return;

    const items = this.state.transactions.filter(t => t.status === 'estimated' && t.groupId === groupId);
    if (!items.length) return;

    if (!confirm(`Delete recurring item "${items[0].description}"?\n\nThis will remove all ${items.length} scheduled occurrence${items.length !== 1 ? 's' : ''}.`)) return;

    this.state.transactions = this.state.transactions.filter(
      t => !(t.status === 'estimated' && t.groupId === groupId)
    );
    this.saveState();
    this.refreshCurrentView();
    this.openManageRecurringModal();
    this.showToast('Recurring item deleted');
  }

  deleteRecurringFromEdit() {
    const groupId = document.getElementById('recGroupId')?.value;
    if (!groupId) { this.closeModal(); return; }

    const items = this.state.transactions.filter(t => t.status === 'estimated' && t.groupId === groupId);
    if (!items.length) { this.closeModal(); return; }

    if (!confirm(`Delete recurring item "${items[0].description}"?\n\nThis will remove all ${items.length} scheduled occurrence${items.length !== 1 ? 's' : ''}.`)) return;

    this.state.transactions = this.state.transactions.filter(
      t => !(t.status === 'estimated' && t.groupId === groupId)
    );
    this.saveState();
    this.closeModal();
    this.refreshCurrentView();
    this.showToast('Recurring item deleted');
  }

  fmt(v) {
    if (isNaN(v) || v === null || v === undefined) return '$0';
    if (v >= 1000000) return '$' + (v / 1000000).toFixed(1) + 'M';
    if (v >= 1000) return '$' + (v / 1000).toFixed(1) + 'K';
    return '$' + v.toFixed(0);
  }

  escapeHtml(str) {
    if (str === null || str === undefined) return '';
    return String(str).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }

  /* ============================================================
   SOFT DELETE / TRASH
   ============================================================ */

  softDeleteTransaction(btn) {
    const id = btn.dataset.txId;
    const tx = this.state.transactions.find(t => t.id === id);
    if (!tx || tx.deletedAt) return;
    tx.deletedAt = new Date().toISOString();
    this.recalculateBalances();
    this.saveState();
    this.refreshCurrentView();
    this.showToast('🗑 Moved to Trash');
  }

  hardDeletePending(btn) {
    const id = btn.dataset.txId;
    if (!confirm('Remove this pending item?')) return;
    this.state.pendingItems = this.state.pendingItems.filter(p => p.id !== id);
    this.saveState();
    this.refreshCurrentView();
    this.showToast('Pending item removed');
  }

  clearPendingItem(btn) {
    const id = btn.dataset.txId;
    const item = this.state.pendingItems.find(p => p.id === id);
    if (!item) return;

    // Determine the category if it's missing (fallback to Misc)
    let cat = item.category;
    if (!cat) {
      const rule = this._findMatchingRule(item.description, null);
      cat = rule && rule.category ? rule.category : 'Miscellaneous';
    }

    // 1. Move to Posted Transactions
    this.state.transactions.push({
      id: `tx_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`,
      account: item.account,
      date: item.date,
      description: item.description,
      nickname: item.nickname,
      category: cat,
      flow: CATEGORY_FLOW_MAP[cat] || 'Flexible Spending',
      amount: item.amount,
      balance: 0, // Will be recalculated by the running balance engine
      status: 'POSTED'
    });

    // 2. Remove from Pending
    this.state.pendingItems = this.state.pendingItems.filter(p => p.id !== id);

    // 3. Recalculate and save
    this.refreshAdjustedPaychecks();
    this.recalculateBalances();
    this.saveState();
    this.refreshCurrentView();
    this.showToast('✅ Pending item marked as Posted');
  }

  bulkSoftDeleteSelected() {
    if (!this.selectedRows.size) return;
    let count = 0;
    this.selectedRows.forEach(id => {
      const tx = this.state.transactions.find(t => t.id === id);
      if (tx && !tx.deletedAt) { tx.deletedAt = new Date().toISOString(); count++; }
    });
    this.selectedRows.clear();
    this.recalculateBalances();
    this.saveState();
    this.refreshCurrentView();
    this.showToast(`🗑 Moved ${count} transaction${count !== 1 ? 's' : ''} to Trash`);
  }

  restoreTransaction(btn) {
    const id = btn.dataset.txId;
    const tx = this.state.transactions.find(t => t.id === id);
    if (!tx || !tx.deletedAt) return;
    delete tx.deletedAt;
    this.recalculateBalances();
    this.saveState();
    this.refreshCurrentView();
    this.openTrashModal();
    this.showToast('✓ Transaction restored');
  }

  permanentlyDeleteTransaction(btn) {
    const id = btn.dataset.txId;
    const tx = this.state.transactions.find(t => t.id === id);
    if (!tx) return;
    if (!confirm(`Permanently delete "${tx.description}"?\n\nThis cannot be undone.`)) return;
    this.state.transactions = this.state.transactions.filter(t => t.id !== id);
    this.recalculateBalances();
    this.saveState();
    this.refreshCurrentView();
    this.openTrashModal();
    this.showToast('Deleted permanently');
  }

  emptyTrash() {
    const items = this.state.transactions.filter(t => t.deletedAt);
    if (!items.length) return;
    if (!confirm(`Permanently delete all ${items.length} transaction${items.length !== 1 ? 's' : ''} in the trash?`)) return;
    if (!confirm('DOUBLE CONFIRMATION: This cannot be undone.')) return;
    this.state.transactions = this.state.transactions.filter(t => !t.deletedAt);
    this.saveState();
    this.refreshCurrentView();
    this.closeModal();
    this.showToast('Trash emptied');
  }

  openTrashModal() {
    const items = this.state.transactions
      .filter(t => t.deletedAt)
      .sort((a, b) => new Date(b.deletedAt) - new Date(a.deletedAt));

    const rows = items.map(t => {
      const colors = CATEGORY_COLORS[t.category] || CATEGORY_COLORS['Miscellaneous'];
      const amtColor = t.amount < 0 ? 'var(--accent-negative)' : 'var(--accent-positive)';
      return `
      <div style="display:flex; justify-content:space-between; align-items:center; background:var(--bg-base); padding:0.65rem 0.85rem; border-radius:var(--radius-sm); border:1px solid var(--border-subtle); margin-bottom:0.5rem; gap:0.5rem;">
        <div style="min-width:0; flex:1;">
          <div style="font-weight:600; font-size:0.85rem; white-space:nowrap; overflow:hidden; text-overflow:ellipsis;">${this.escapeHtml(t.nickname || t.description)}</div>
          <div style="font-size:0.7rem; color:var(--text-dim); margin-top:3px;">
            <span class="mono">${this.escapeHtml(t.date)}</span>
            <span class="badge" style="font-size:0.6rem; background:${colors.bg}; color:${colors.color}; border:1px solid ${colors.border}; margin-left:6px;">${this.escapeHtml(t.category)}</span>
          </div>
        </div>
        <div style="display:flex; align-items:center; gap:0.4rem; flex-shrink:0;">
          <span class="mono" style="font-size:0.85rem; font-weight:700; color:${amtColor};">$${(parseFloat(t.amount) || 0).toFixed(2)}</span>
          <button class="btn btn-sm" data-action="restoreTransaction" data-tx-id="${this.escapeHtml(t.id)}" title="Restore">↩</button>
          <button class="btn btn-sm btn-danger" data-action="permanentlyDeleteTransaction" data-tx-id="${this.escapeHtml(t.id)}" title="Delete permanently">🗑</button>
        </div>
      </div>`;
    }).join('');

    this.openModal(`
    <div class="modal-overlay active">
      <div class="modal" style="max-width:720px;">
        <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:1rem;">
          <h2 style="font-size:1.2rem; font-weight:700;">🗑 Trash</h2>
          <button class="btn btn-sm" data-action="closeModal">Close</button>
        </div>
        <div style="font-size:0.75rem; color:var(--text-muted); margin-bottom:1rem; padding:0.6rem 0.85rem; background:rgba(255,176,32,0.06); border:1px solid rgba(255,176,32,0.25); border-radius:var(--radius-sm); line-height:1.5;">
          Deleted transactions sit here until you empty the trash.
          <strong style="color:var(--accent-pending);">Restore</strong> to bring one back, or <strong style="color:var(--accent-negative);">delete permanently</strong> to purge it forever.
          Soft-deleted items do not count toward balances or charts.
        </div>
        ${items.length === 0
        ? '<div style="color:var(--text-muted); text-align:center; padding:2rem 0; font-size:0.9rem;">Trash is empty.</div>'
        : rows}
        ${items.length > 0
        ? `<div style="display:flex; justify-content:flex-end; gap:0.5rem; margin-top:1rem;">
               <button class="btn btn-danger btn-sm" data-action="emptyTrash">Empty Trash (${items.length})</button>
             </div>`
        : ''}
      </div>
    </div>`);
  }

  showToast(msg) {
    const c = document.getElementById('toastContainer');
    if (!c) return;
    const t = document.createElement('div');
    t.className = 'toast';
    t.innerText = msg;
    c.appendChild(t);
    setTimeout(() => t.remove(), 3000);
  }
}


const MONEY_UI_ACTIONS = new Set(["openCreditCardEditor", "addBracketRow", "addNewRule", "bulkLockSelected", "bulkSoftDeleteSelected", "bulkToggleLockSelected", "bulkUnlockSelected", "cancelRuleEdit", "changeMonth", "clearPendingItem", "clearSelection", "closeDrawer", "closeModal", "commitImport", "deleteLoan", "deleteProfile", "deleteRecurringFromEdit", "deleteRecurringGroup", "deleteRule", "deleteScenario", "deleteTaxState", "deleteVault", "editRule", "emptyTrash", "hardDeletePending", "makeTransactionRecurring", "openPaycheckEdit", "resetPaycheckEdit", "moveRuleDown", "moveRuleUp", "newTaxState", "openAddLoanModal", "openAddPendingModal", "openAddScenarioModal", "openEditBalanceModal", "openEditLoanModal", "openEditRecurringModal", "openEditScenarioModal", "openEditVaultModal", "openImportWizard", "openManageRecurringModal", "openReconcileModal", "openRecurringModal", "openReminderListModal", "openRulesModal", "openSettingsModal", "openTaxBracketModal", "openTransferModal", "openTrashModal", "openVaultModal", "openVaultTransferModal", "permanentlyDeleteTransaction", "recalculateVaultsAndSync", "removeBracketRow", "renderCalendarChart", "renderCharts", "resetTaxBrackets", "restoreTransaction", "saveEditedBalance", "saveEditedLoan", "saveEditedScenario", "saveEditedVault", "saveLoan", "savePendingItem", "saveReconcileItems", "saveRecurringForm", "saveScenario", "saveTaxBrackets", "saveVault", "saveVaultTransfer", "softDeleteTransaction", "startBankSync", "switchProfile", "switchTab", "syncForecaster", "toggleDensity", "toggleLockedFilter", "triggerCsvUpload", "trimRecurringAndClose"]);
const moneyUiHandlers = {
click: {
h0(event) { app.shareProfileFile(); },
h1(event) { app.exportCurrentProfile(); },
h2(event) { app.triggerImportProfile(); },
h3(event) { app.copyRawData(); },
h4(event) { app.pasteRawData(); },
h5(event) { app.openSettingsModal('storage'); },
h6(event) { app.openSettingsModal('backup'); },
h7(event) { app.openSettingsModal('appearance'); },
h8(event) { app.openSettingsModal('home'); },
h9(event) { app.clearCurrentProfileData(); },
h10(event) { app.resetTheme(); },
h11(event) { app.closeModal(); app.openRecurringReminderModal(this.dataset.uiValue); },
h12(event) { app.dismissReminder(this.dataset.uiValue); },
h13(event) { document.getElementById('reminderNewAmount').value = this.dataset.uiValue; },
h14(event) { app.handleReminderAction(this.dataset.uiValue, 'future'); },
h15(event) { app.handleReminderAction(this.dataset.uiValue, 'once'); },
h16(event) { app.markBillAsPaid(this.dataset.uiValue); },
h17(event) { app.autoCalcPI(); },
h18(event) { app.toggleAmountSign('pendingAmount'); },
h19(event) { app.showToast('✅ Balances match perfectly!'); },
h20(event) { app.addReconcileItemRow(); },
h21(event) { this.parentElement.remove(); app.updateReconcileGap();; },
h23(event) { app.guessRecurringAmount(); },
h24(event) { app.openStorageFullModal(); },
h25(event) { app.dismissStorageBanner(); }
},
input: {
h0(event) { app.previewThemeColor(this.dataset.uiValue, this.value); },
h1(event) { app.debouncedPaycheck(); },
h2(event) { app.debouncedForecaster(); },
h3(event) { app.debouncedAPY(); },
h4(event) { app.markPIManual(); },
h5(event) { app.debouncedDebtSim(); },
h6(event) { app.filterLoanBills(); },
h7(event) { app.updateReconcileGap(); },
h8(event) { app.updateScenarioPreview(); }
},
change: {
h0(event) { app.updateDashBillRange(this.value); },
h1(event) { app.onDashSpendingChange(this.value); },
h2(event) { app.updateSafeToSpendMode(this.value); },
h3(event) { app.calculatePaycheck(); },
h4(event) { app.updateApySource(); },
h5(event) { app.onSimLoanChange(); },
h6(event) { app.loadBracketEditor(this.value); },
h7(event) { app.onScenarioTypeChange(); },
h8(event) { app.updateScenarioPreview(); },
h9(event) { app.onScenarioLoanChange(); },
h10(event) { app.toggleReminderInput(); },
h11(event) { app.onRecurringEndTypeChange(); },
h12(event) { app.syncRecurringAmountDirection(); },
h13(event) { app.updateRecurringLoanBreakdown(); }
},
mouseenter: {
h0(event) { app.showLegendTooltip(event, this.dataset.uiValue); }
},
mouseleave: {
h0(event) { app.hideLegendTooltip(); }
},
focus: {
h0(event) { this.select(); }
},
};
for (const [type, handlers] of Object.entries(moneyUiHandlers)) {
  document.addEventListener(type, (event) => {
    const attr = 'data-ui-' + type;
    const el = event.target instanceof Element && (['mouseenter','mouseleave','focus'].includes(type) ? event.target : event.target.closest('[' + attr + ']'));
    if (el && Object.hasOwn(handlers, el.getAttribute(attr))) handlers[el.getAttribute(attr)].call(el, event);
  }, true);
}

document.addEventListener('submit', (event) => {
  if (!(event.target instanceof HTMLFormElement)) return;
  if (event.target.matches('[data-payday-buffer]')) {
    event.preventDefault();
    app.savePaydayBuffer(event.target);
  } else if (event.target.matches('#editPaycheckForm')) {
    event.preventDefault();
    app.savePaycheckEdit(event.target);
  }
});

const app = new MoneyTrackerApp();
window.onload = () => app.init();
