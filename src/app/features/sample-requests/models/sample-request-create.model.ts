export interface SampleRequestCreateRequest {
  readonly requestNo: string;
  readonly projectId: number;
  readonly supplierId: number;
  readonly requestDate: string;
  readonly dueDate: string | null;
  readonly typeCode: string | null;
  readonly remarks: string | null;
  readonly details: readonly {
    readonly lineNo: number;
    readonly productId: number;
    readonly requestQuantity: number;
    readonly sampleQuantity: number;
    readonly unitCode: string;
    readonly targetUnitPrice: number | null;
    readonly specification: string | null;
  }[];
}

export interface SampleRequestCreateOptions {
  readonly suppliers: readonly {
    readonly id: number;
    readonly code: string;
    readonly name: string;
  }[];
  readonly products: readonly {
    readonly id: number;
    readonly code: string;
    readonly name: string;
    readonly defaultUnitCode: string;
  }[];
}

