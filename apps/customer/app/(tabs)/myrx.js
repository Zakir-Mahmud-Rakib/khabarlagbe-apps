import MedicineList from '../medicine/list';
import { useKind } from '../../src/kind';

// The Requests tab: a real tab so the bottom bar stays on screen.
export default function MyRequests() {
  useKind();
  return <MedicineList tab />;
}
