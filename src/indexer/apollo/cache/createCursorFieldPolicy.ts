import type { FieldPolicy } from '@apollo/client';
import cursorBasedPagination, {
  type CursorBasedPaginationOptions
} from '../helpers/cursorBasedPagination';

const createCursorFieldPolicy = (
  keyArgs: FieldPolicy['keyArgs'],
  options?: CursorBasedPaginationOptions
): FieldPolicy => cursorBasedPagination(keyArgs, options);

export default createCursorFieldPolicy;
