import { useParams } from "react-router";

/** The record id in the address, or null when it isn't a whole number above zero. */
export function useRecordId(): number | null {
  const { id } = useParams();
  if (!id || !/^\d+$/.test(id)) return null;
  const value = Number(id);
  return Number.isSafeInteger(value) && value > 0 ? value : null;
}
