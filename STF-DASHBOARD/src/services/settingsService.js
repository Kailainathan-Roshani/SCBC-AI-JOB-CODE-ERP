import { COLLECTIONS } from '../firebase/collections';
import { DEFAULT_APP_SETTINGS, DEFAULT_TAX_RULES } from '../utils/ssclRules';
import {
  generateId,
  getRecord,
  listRecords,
  removeRecord,
  saveRecord,
  subscribeCollection,
} from './firestoreService';
import { logAuditEvent } from './auditService';

export async function ensureDefaultRulesAndSettings() {
  const existingSettings = await getRecord(COLLECTIONS.APP_SETTINGS, 'global');
  if (!existingSettings) {
    await saveRecord(COLLECTIONS.APP_SETTINGS, 'global', DEFAULT_APP_SETTINGS, { isNew: true });
  }

  const existingRules = await listRecords(COLLECTIONS.STF_TAX_RULES);
  if (existingRules.length === 0) {
    await Promise.all(
      DEFAULT_TAX_RULES.map((rule) =>
        saveRecord(COLLECTIONS.STF_TAX_RULES, rule.id, rule, { isNew: true })
      )
    );
  }
}

export function subscribeAppSettings(cb, onErr) {
  return subscribeCollection(
    COLLECTIONS.APP_SETTINGS,
    (items) => {
      const globalDoc = items.find((i) => i.id === 'global');
      cb(globalDoc ? { ...DEFAULT_APP_SETTINGS, ...globalDoc } : DEFAULT_APP_SETTINGS);
    },
    onErr
  );
}

export function subscribeTaxRules(cb, onErr) {
  return subscribeCollection(
    COLLECTIONS.STF_TAX_RULES,
    (items) => {
      const list = items.length ? items : DEFAULT_TAX_RULES;
      cb([...list].sort((a, b) => (a.effectiveFrom || '').localeCompare(b.effectiveFrom || '')));
    },
    onErr
  );
}

export async function saveAppSettings(nextSettings) {
  const nextVersion = Number(nextSettings.ruleVersion || 1) + 1;
  const payload = {
    ...DEFAULT_APP_SETTINGS,
    ...nextSettings,
    id: 'global',
    ruleVersion: nextVersion,
    lastUpdatedBy: 'System',
  };
  const saved = await saveRecord(COLLECTIONS.APP_SETTINGS, 'global', payload);

  await logAuditEvent({
    action: 'Tax Rules Updated',
    relatedRecord: `Global App & Period Settings (v${nextVersion})`,
    staffName: 'System',
    staffId: '',
    description: `Updated STF system & tax configuration (Version ${nextVersion}). Historical filings retain their original calculation snapshot.`,
  });

  return saved;
}

export async function saveTaxRule(ruleData, { existingId = null, currentSettings } = {}) {
  const id = existingId || generateId('rule');
  const nextVersion = Number(currentSettings?.ruleVersion || 1) + 1;

  const payload = {
    ...ruleData,
    id,
    rateOrPercentage: Number(ruleData.rateOrPercentage || 0),
    quarterlyThreshold: ruleData.quarterlyThreshold ? Number(ruleData.quarterlyThreshold) : 0,
    annualThreshold: ruleData.annualThreshold ? Number(ruleData.annualThreshold) : 0,
    version: nextVersion,
    lastUpdatedBy: 'System',
  };

  const saved = await saveRecord(COLLECTIONS.STF_TAX_RULES, id, payload, { isNew: !existingId });

  await saveRecord(COLLECTIONS.APP_SETTINGS, 'global', {
    ...(currentSettings || DEFAULT_APP_SETTINGS),
    id: 'global',
    ruleVersion: nextVersion,
    lastUpdatedBy: 'System',
  });

  await logAuditEvent({
    action: 'Tax Rules Updated',
    relatedRecord: `${payload.ruleName} (v${nextVersion})`,
    staffName: 'System',
    staffId: '',
    description: `${existingId ? 'Updated' : 'Added'} rule "${payload.ruleName}" (${payload.rateOrPercentage}%, Effective: ${payload.effectiveFrom || 'N/A'} to ${payload.effectiveTo || 'Open'}).`,
  });

  return saved;
}

export async function deleteTaxRule(rule) {
  await removeRecord(COLLECTIONS.STF_TAX_RULES, rule.id);
  await logAuditEvent({
    action: 'Tax Rules Updated',
    relatedRecord: rule.ruleName,
    staffName: 'System',
    staffId: '',
    description: `Removed tax rule "${rule.ruleName}".`,
  });
  return true;
}
