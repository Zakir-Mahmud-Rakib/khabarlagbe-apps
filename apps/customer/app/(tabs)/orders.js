import OrdersList from '../../src/OrdersList';
import { useKind } from '../../src/kind';

export default function Orders() {
  useKind();
  return <OrdersList />;
}
