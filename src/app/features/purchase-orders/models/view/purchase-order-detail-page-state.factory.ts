import { PurchaseOrderDetailPageState } from './purchase-order-detail-page-state.model';

export function createInitialPurchaseOrderDetailPageState():
  PurchaseOrderDetailPageState {

  return {
    dataContext: undefined,

    layoutTree: undefined,

    fieldDefinitions: new Map(),

    workflow: undefined,


    validation: {
      valid: true,
      errors: []
    },

    loading: {
      page: false,
      businessData: false,
      metadata: false,
      workflow: false
    },

    initialized: false,

    mode: 'VIEW',

    error: undefined
  };
}