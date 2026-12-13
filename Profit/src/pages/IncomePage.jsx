import { TrendingUp } from 'lucide-react';
import TransactionModule from '../components/modules/TransactionModule';
import { INCOME_CATEGORIES } from '../constants/options';
import { useSettings } from '../context/SettingsContext';
import { COLLECTIONS } from '../services/firestoreService';

export default function IncomePage() {
  const { settings } = useSettings();

  return (
    <TransactionModule
      collectionName={COLLECTIONS.INCOMES}
      storageFolder="income-documents"
      entitySingular="Income"
      entityPlural="Incomes"
      idFieldName="incomeId"
      idLabel="Income ID"
      idPrefix={settings.incomePrefix || 'INC'}
      titleFieldLabel="Income Title"
      categoryFieldLabel="Income Category"
      amountFieldLabel="Income Amount"
      dateFieldName="incomeDate"
      dateFieldLabel="Income Date"
      categories={INCOME_CATEGORIES}
      icon={TrendingUp}
      amountTone="positive"
    />
  );
}
