import { create } from 'zustand';
import { api } from './api';
import { useAuth } from './store';

// The rider's own profile: vehicle (locked), documents status. Home and Profile read this.
export const useMe = create((set) => ({
  me: null,
  loaded: false,
  load: async () => {
    try {
      const d = await api.get('/auth/me');
      set({ me: d.user, loaded: true });
      useAuth.setState((s) => ({ user: { ...s.user, name: d.user.name, avatar: d.user.avatar } }));
      return d.user;
    } catch { set({ loaded: true }); return null; }
  },
}));

export const kycOf = (me) => me?.rider?.kyc?.status || 'none';
export const isCycle = (me) => me?.rider?.vehicleType === 'bicycle';
// Which documents the rider must send. Cycle: own NID + family guarantor NID. Bike: everything.
export const docKeysFor = (vt) => (vt === 'bicycle'
  ? ['nidFront', 'nidBack', 'guarantorNidFront', 'guarantorNidBack']
  : ['nidFront', 'nidBack', 'selfie', 'license', 'licenseBack', 'bikePapers', 'bikePapersBack']);
export const DOC_TITLES = {
  nidFront: 'Your NID card, front', nidBack: 'Your NID card, back',
  guarantorNidFront: "Guarantor's NID, front", guarantorNidBack: "Guarantor's NID, back",
  selfie: 'Selfie holding your NID', license: 'Driving licence, front', licenseBack: 'Driving licence, back',
  bikePapers: 'Bike papers, front', bikePapersBack: 'Bike papers, back',
};
