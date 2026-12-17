import React, { useRef } from 'react';
import { BottomSheet } from './BottomSheet';
import { useLanguage } from '../store/LanguageContext';
import { useTheme } from '../store/ThemeContext';
import { useDebtContext, type Person, type Transaction } from '../store/DebtContext';
import { triggerHaptic } from '../utils/haptics';
import { Moon, Sun, Monitor, DollarSign, Download, Upload } from 'lucide-react';

interface SettingsSheetProps {
  isOpen: boolean;
  onClose: () => void;
}

export const SettingsSheet: React.FC<SettingsSheetProps> = ({ isOpen, onClose }) => {
  const { t, lang, setLang } = useLanguage();
  const { theme, setTheme } = useTheme();
  const { people, transactions, replaceAllData } = useDebtContext();
  const backupInputRef = useRef<HTMLInputElement>(null);

  const exportBackup = () => {
    const backup = {
      format: 'debt-tracker-backup',
      version: 1,
      exportedAt: new Date().toISOString(),
      people,
      transactions,
    };
    const blob = new Blob([JSON.stringify(backup, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `debt-tracker-backup-${new Date().toISOString().slice(0, 10)}.json`;
    link.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    triggerHaptic('success');
    window.alert(t('backupReady'));
  };

  const importBackup = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;

    try {
      const data: unknown = JSON.parse(await file.text());
      if (!data || typeof data !== 'object') throw new Error('Invalid backup');
      const candidate = data as { format?: unknown; version?: unknown; people?: unknown; transactions?: unknown };
      if (candidate.format !== 'debt-tracker-backup' || candidate.version !== 1 || !Array.isArray(candidate.people) || !Array.isArray(candidate.transactions)) throw new Error('Invalid backup');

      const restoredPeople = candidate.people as Person[];
      const restoredTransactions = candidate.transactions as Transaction[];
      const personIds = new Set<string>();
      const peopleValid = restoredPeople.every((person) => {
        if (!person || typeof person.id !== 'string' || typeof person.name !== 'string' || (person.note !== undefined && typeof person.note !== 'string') || (person.avatar !== undefined && typeof person.avatar !== 'string')) return false;
        personIds.add(person.id);
        return true;
      });
      const transactionsValid = restoredTransactions.every((transaction) =>
        transaction && typeof transaction.id === 'string' && typeof transaction.personId === 'string' && personIds.has(transaction.personId) &&
        typeof transaction.amount === 'number' && Number.isFinite(transaction.amount) && typeof transaction.date === 'number' && Number.isFinite(transaction.date) &&
        (transaction.note === undefined || typeof transaction.note === 'string')
      );
      if (!peopleValid || !transactionsValid) throw new Error('Invalid backup');

      if (!window.confirm(t('backupConfirmReplace'))) return;
      replaceAllData(
        restoredPeople.map((person) => ({ ...person, note: person.note || '' })),
        restoredTransactions.map((transaction) => ({ ...transaction, note: transaction.note || '' }))
      );
      triggerHaptic('success');
      window.alert(t('backupImported'));
    } catch {
      window.alert(t('backupInvalid'));
    }
  };

  return (
    <BottomSheet isOpen={isOpen} onClose={onClose} title={t('settings') || 'Cài đặt'}>
      <div className="flex-col" style={{ marginTop: '8px', gap: '32px' }}>
        
        {/* Theme Settings */}
        <div>
          <h4 style={{ marginBottom: '12px', fontSize: '13px', color: 'var(--text-secondary)', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
            {t('theme') || 'Giao diện'}
          </h4>
          <div className="amount-type-toggle" style={{ marginBottom: 0 }}>
            <div 
              className={`toggle-btn ${theme === 'light' ? 'active' : ''}`}
              style={{ padding: '10px 8px', fontSize: '14px' }}
              onClick={() => { triggerHaptic('light'); setTheme('light'); }}
            >
              <Sun size={18} /> {t('light') || 'Sáng'}
            </div>
            <div 
              className={`toggle-btn ${theme === 'dark' ? 'active' : ''}`}
              style={{ padding: '10px 8px', fontSize: '14px' }}
              onClick={() => { triggerHaptic('light'); setTheme('dark'); }}
            >
              <Moon size={18} /> {t('dark') || 'Tối'}
            </div>
            <div 
              className={`toggle-btn ${theme === 'system' ? 'active' : ''}`}
              style={{ padding: '10px 8px', fontSize: '14px' }}
              onClick={() => { triggerHaptic('light'); setTheme('system'); }}
            >
              <Monitor size={18} /> {t('system') || 'Tự động'}
            </div>
          </div>
        </div>

        {/* Language Settings */}
        <div>
          <h4 style={{ marginBottom: '12px', fontSize: '13px', color: 'var(--text-secondary)', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
            {t('language') || 'Ngôn ngữ'}
          </h4>
          <div className="amount-type-toggle" style={{ marginBottom: 0 }}>
            <div 
              className={`toggle-btn ${lang === 'vi' ? 'active' : ''}`}
              style={{ padding: '10px 8px', fontSize: '14px' }}
              onClick={() => { triggerHaptic('light'); setLang('vi'); }}
            >
              Tiếng Việt
            </div>
            <div 
              className={`toggle-btn ${lang === 'en' ? 'active' : ''}`}
              style={{ padding: '10px 8px', fontSize: '14px' }}
              onClick={() => { triggerHaptic('light'); setLang('en'); }}
            >
              English
            </div>
          </div>
        </div>

        {/* Local data backup */}
        <div>
          <h4 style={{ marginBottom: '8px', fontSize: '13px', color: 'var(--text-secondary)', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
            {t('backupSection')}
          </h4>
          <p className="text-secondary" style={{ fontSize: '13px', marginBottom: '12px' }}>{t('backupDescription')}</p>
          <div className="flex-col" style={{ gap: '10px' }}>
            <button className="btn-primary flex items-center justify-center gap-2" onClick={exportBackup}>
              <Download size={18} /> {t('exportBackup')}
            </button>
            <button
              className="flex items-center justify-center gap-2"
              style={{ width: '100%', padding: '14px', borderRadius: 'var(--radius-md)', backgroundColor: 'var(--bg-tertiary)', color: 'var(--text-primary)', fontSize: '16px', fontWeight: 600 }}
              onClick={() => backupInputRef.current?.click()}
            >
              <Upload size={18} /> {t('importBackup')}
            </button>
            <input ref={backupInputRef} type="file" accept=".json,application/json" style={{ display: 'none' }} onChange={importBackup} />
          </div>
        </div>

        {/* Currency / Format Placeholder */}
        <div style={{ paddingBottom: '20px' }}>
          <h4 style={{ marginBottom: '12px', fontSize: '13px', color: 'var(--text-secondary)', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
            {t('currencyFormat') || 'Định dạng tiền tệ'} ({t('comingSoon') || 'Sắp ra mắt'})
          </h4>
          <div 
            style={{ 
              padding: '16px', backgroundColor: 'var(--bg-tertiary)', 
              borderRadius: 'var(--radius-md)', display: 'flex', alignItems: 'center', gap: '12px',
              opacity: 0.5
            }}
          >
            <div style={{ 
              backgroundColor: 'var(--bg-secondary)', 
              width: '36px', height: '36px', 
              borderRadius: '50%',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              flexShrink: 0
            }}>
              <DollarSign size={20} color="var(--text-secondary)" />
            </div>
            <div>
              <div style={{ fontWeight: '500', fontSize: '16px' }}>VND (₫)</div>
              <div style={{ fontSize: '13px', color: 'var(--text-secondary)', marginTop: '2px' }}>100,000 ₫</div>
            </div>
          </div>
        </div>

      </div>
    </BottomSheet>
  );
};
