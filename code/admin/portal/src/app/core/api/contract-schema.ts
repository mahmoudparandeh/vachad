// فرادادهٔ OpenAPI برای رابط پویا؛ این‌ها توصیفگر schema هستند و مدل بدنهٔ API نیستند.
export interface ContractSchema {
  $ref?: string;
  type?: string;
  format?: string;
  description?: string;
  properties?: Record<string, ContractSchema>;
  required?: readonly string[];
  enum?: readonly (string | number | boolean)[];
  allOf?: readonly ContractSchema[];
  oneOf?: readonly ContractSchema[];
  anyOf?: readonly ContractSchema[];
  not?: ContractSchema;
  items?: ContractSchema;
  nullable?: boolean;
  deprecated?: boolean;
  default?: unknown;
  additionalProperties?: boolean | ContractSchema;
  minLength?: number;
  maxLength?: number;
  minimum?: number;
  maximum?: number;
  minItems?: number;
  maxItems?: number;
  uniqueItems?: boolean;
  pattern?: string;
  example?: unknown;
}

export interface QueryParameter {
  name: string;
  in: string;
  required: boolean;
  description?: string;
  schema: ContractSchema;
}

export interface OperationContract {
  path: string;
  method: string;
  permissions: readonly string[];
  query: readonly QueryParameter[];
  body?: ContractSchema;
  binary: boolean;
}
