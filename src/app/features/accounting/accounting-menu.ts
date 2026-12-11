export const ACCOUNTING_MENU = [
  { id: 'journals', resource: 'journal', title: '仕訳管理', items: [
    { path: 'list', label: '仕訳一覧・検索' },
    { path: 'new', label: '仕訳入力' },
    { path: 'approval', label: '承認・転記' },
  ] },
  { id: 'receivables', resource: 'receivable', title: '売掛・入金管理', items: [
    { path: 'list', label: '売掛一覧' },
    { path: 'receipts', label: '入金登録・消込' },
    { path: 'aging', label: '回収予定・滞留一覧' },
  ] },
  { id: 'payables', resource: 'payable', title: '買掛・支払管理', items: [
    { path: 'list', label: '買掛一覧' },
    { path: 'schedule', label: '支払予定' },
    { path: 'payments', label: '支払登録・消込' },
  ] },
  { id: 'assets', resource: 'fixed_asset', title: '固定資産管理', items: [
    { path: 'list', label: '固定資産一覧・資産台帳' },
    { path: 'new', label: '固定資産マスタ登録' },
    { path: 'acquisition', label: '資産取得登録・転記' },
    { path: 'depreciation-plan', label: '減価償却計画' },
    { path: 'depreciation-runs', label: '減価償却実行・結果' },
    { path: 'balances', label: '資産残高・増減明細' },
  ] },
  { id: 'reports', resource: 'accounting_report', title: '帳票', items: [
    { path: 'journal', label: '仕訳帳' },
    { path: 'ledger', label: '総勘定元帳' },
    { path: 'trial-balance', label: '試算表' },
    { path: 'balance-sheet', label: '貸借対照表' },
    { path: 'income-statement', label: '損益計算書' },
  ] },
  { id: 'settings', resource: 'accounting_setting', title: '会計設定', items: [
    { path: 'accounts', label: '勘定科目・補助科目' },
    { path: 'tax-bank', label: '税区分・銀行口座' },
    { path: 'periods', label: '会計期間・月次締め' },
    { path: 'asset-classes', label: '資産クラス' },
    { path: 'depreciation-methods', label: '償却方法・償却領域' },
    { path: 'asset-account-settings', label: '固定資産勘定設定' },
  ] },
];
