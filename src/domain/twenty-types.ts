/**
 * Twenty CRM Domain Types
 *
 * Type definitions for Twenty CRM entities.
 * Based on Twenty's standard objects and fields.
 */

/**
 * Person entity (standard Twenty object)
 */
export interface Person {
  id: string;
  name: {
    firstName: string;
    lastName: string;
  };
  email?: string;
  phone?: string;
  city?: string;
  companyId?: string;
  position?: string;
  createdAt?: string;
  updatedAt?: string;
}

/**
 * Company entity (standard Twenty object)
 */
export interface Company {
  id: string;
  name: string;
  domainName?: string;
  address?: string;
  employees?: number;
  idealCustomerProfile?: boolean;
  createdAt?: string;
  updatedAt?: string;
}

/**
 * Opportunity entity (standard Twenty object)
 */
export interface Opportunity {
  id: string;
  name: string;
  amount?: {
    amountMicros: number;
    currencyCode: string;
  };
  closeDate?: string;
  stage?: string;
  probability?: number;
  pointOfContactId?: string;
  companyId?: string;
  createdAt?: string;
  updatedAt?: string;
}

/**
 * Note entity (standard Twenty object)
 */
export interface Note {
  id: string;
  title?: string;
  body?: string;
  position?: number;
  createdAt?: string;
  updatedAt?: string;
}

/**
 * Task entity (standard Twenty object)
 */
export interface Task {
  id: string;
  title: string;
  body?: string;
  dueAt?: string;
  status?: 'TODO' | 'IN_PROGRESS' | 'DONE';
  assigneeId?: string;
  position?: number;
  createdAt?: string;
  updatedAt?: string;
}

/**
 * Generic result type for Twenty operations
 */
export interface TwentyResult<T> {
  success: boolean;
  data?: T;
  error?: string;
}

/**
 * List result with pagination
 */
export interface TwentyListResult<T> {
  success: boolean;
  data?: T[];
  totalCount?: number;
  error?: string;
}

/**
 * Filter options for list queries
 */
export interface FilterOptions {
  limit?: number;
  offset?: number;
  orderBy?: {
    field: string;
    direction: 'ASC' | 'DESC';
  };
  filter?: Record<string, any>;
}
