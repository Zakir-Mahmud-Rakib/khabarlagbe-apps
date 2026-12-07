export const STATUS_LABEL = {
  pending: 'Order placed',
  accepted: 'Accepted',
  preparing: 'Preparing',
  ready: 'Ready for pickup',
  picked_up: 'On the way',
  delivered: 'Delivered',
  cancelled: 'Cancelled',
  rejected: 'Rejected',
};

export const STATUS_COLOR = {
  pending: '#F5A623',
  accepted: '#3B82F6',
  preparing: '#3B82F6',
  ready: '#8B5CF6',
  picked_up: '#8B5CF6',
  delivered: '#2DB36B',
  cancelled: '#E5484D',
  rejected: '#E5484D',
};

// Steps shown on the tracking screen, in order
export const STEPS = ['pending', 'accepted', 'preparing', 'ready', 'picked_up', 'delivered'];

export const isActive = (s) => !['delivered', 'cancelled', 'rejected'].includes(s);
