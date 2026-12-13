import { Receipt } from 'lucide-react';
import TransactionModule from '../components/modules/TransactionModule';
import { EXPENSE_CATEGORIES } from '../constants/options';
import { useSettings } from '../context/SettingsContext';
import { COLLECTIONS } from '../services/firestoreService';

export default function ExpensePage() {
  const { settings } = useSettings();

  return (
    <TransactionModule
      collectionName={COLLECTIONS.EXPENSES}
      storageFolder="expense-documents"
      entitySingular="Expense"
      entityPlural="Expenses"
      idFieldName="expenseId"
      idLabel="Expense ID"
      idPrefix={settings.expensePrefix || 'EXP'}
      titleFieldLabel="Expense Title"
      categoryFieldLabel="Expense Category"
      amountFieldLabel="Expense Amount"
      dateFieldName="expenseDate"
      dateFieldLabel="Expense Date"
      categories={EXPENSE_CATEGORIES}
      icon={Receipt}
      amountTone="negative"
    />
  );
}
