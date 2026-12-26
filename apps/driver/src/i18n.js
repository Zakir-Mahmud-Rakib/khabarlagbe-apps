import { create } from 'zustand';
import * as SecureStore from 'expo-secure-store';

// Bangla is the default. The driver can switch to English at any time (Account tab or the header chip).
export const useLang = create((set) => ({
  lang: 'bn',
  load: async () => {
    try {
      const v = await SecureStore.getItemAsync('lang');
      if (v === 'en' || v === 'bn') set({ lang: v });
    } catch {}
  },
  setLang: async (lang) => {
    set({ lang });
    try { await SecureStore.setItemAsync('lang', lang); } catch {}
  },
}));

const BN = '০১২৩৪৫৬৭৮৯';
// Digits follow the language: 120 becomes ১২০ in Bangla.
export const nd = (x) => {
  const s = String(x);
  return useLang.getState().lang === 'bn' ? s.replace(/\d/g, (d) => BN[d]) : s;
};

const D = {
  bn: {
    online: 'অনলাইন', offline: 'অফলাইন',
    home: 'হোম', leaderboard: 'লিডারবোর্ড', earnings: 'আয়', account: 'অ্যাকাউন্ট',
    langName: 'বাংলা', langOther: 'English', language: 'ভাষা',
    loginTitle: 'ড্রাইভার লগইন', loginSub: 'রাইড নিতে আপনার নম্বর দিয়ে ঢুকুন',
    phone: 'ফোন নম্বর', password: 'পাসওয়ার্ড', yourPassword: 'আপনার পাসওয়ার্ড', showPw: 'পাসওয়ার্ড দেখান', hidePw: 'পাসওয়ার্ড লুকান',
    enterPhonePw: 'ফোন নম্বর ও পাসওয়ার্ড দিন', login: 'লগইন', newDriver: 'নতুন ড্রাইভার? অ্যাকাউন্ট খুলুন',
    forgot: 'পাসওয়ার্ড ভুলে গেলে খাবার লাগবে-র সাপোর্টকে বলুন, তারা বদলে দেবে।',
    forgotLink: 'পাসওয়ার্ড ভুলে গেছেন?', fpTitle: 'পাসওয়ার্ড ভুলে গেছেন?', fpSub: 'আপনার ফোনে একটি কোড পাঠানো হবে।', fpNeedPhone: 'অ্যাকাউন্টের ফোন নম্বর দিন',
    fpSetTitle: 'নতুন পাসওয়ার্ড দিন', fpSetSub: 'কোডটি দিন ও নতুন পাসওয়ার্ড ঠিক করুন।', fpCode: '৬ ডিজিটের কোড', fpNewPw: 'নতুন পাসওয়ার্ড', fpChange: 'পাসওয়ার্ড বদলান',
    fpNeedCode: 'SMS-এর ৬ ডিজিটের কোড দিন', fpNeedPw: 'নতুন পাসওয়ার্ড কমপক্ষে ৬ অক্ষরের হতে হবে', fpDone: 'পাসওয়ার্ড বদলেছে', fpDoneSub: 'এখন নতুন পাসওয়ার্ড দিয়ে লগইন করুন।', fpBack: 'লগইনে ফিরুন',
    wrongApp: 'এই অ্যাপ শুধু ড্রাইভারদের জন্য।',
    regTitle: 'ড্রাইভার হোন', regSub: 'অ্যাকাউন্ট খুলুন, তারপর গাড়ি ও কাগজ জমা দিন।', verifyTitle: 'ফোন যাচাই করুন', verifySub: '৬ ডিজিটের কোডটি দিন।',
    fullName: 'পুরো নাম', yourName: 'আপনার নাম', pw6: 'কমপক্ষে ৬ অক্ষর', regNeed: 'নাম, ফোন ও ৬ অক্ষরের পাসওয়ার্ড দিতে হবে',
    sendCode: 'কোড পাঠান', verifyCode: 'যাচাইয়ের কোড', enterCode: 'SMS-এর ৬ ডিজিটের কোড দিন', verifyCreate: 'যাচাই করে অ্যাকাউন্ট খুলুন',
    resendIn: 'আবার কোড পাঠানো যাবে', resend: 'আবার কোড পাঠান', haveAccount: 'আমার অ্যাকাউন্ট আছে',
    // home
    finishProfile: 'প্রোফাইল শেষ করুন', docsDone: '{n}/৫ কাগজ জমা হয়েছে', submitDocs: 'জমা দিন', inReview: 'কাগজ রিভিউয়ে আছে', inReviewSub: 'অনুমোদন হলেই আপনাকে জানাব।',
    rejected: 'কাগজ বাতিল হয়েছে', fixDocs: 'ঠিক করুন',
    todayEarn: 'আজকের আয়', commissionDue: 'কমিশন বাকি',
    goOnlineHint: 'রাইড পেতে ওপরের সুইচ চালু করে অনলাইন হন।', needApproval: 'কাগজ অনুমোদনের পর অনলাইন হতে পারবেন।',
    waiting: 'আপনি অনলাইন। রাইড রিকোয়েস্টের অপেক্ষায়…', noRequests: 'এখন কাছে কোনো রিকোয়েস্ট নেই। অ্যাপ খোলা রাখুন।',
    currentRide: 'চলমান রাইড', goPickup: 'পিকআপে যান', waitPassenger: 'যাত্রীর জন্য অপেক্ষা', tripOn: 'ট্রিপ চলছে',
    fareCash: 'ভাড়া {x} · যাত্রীর কাছ থেকে নগদ', call: 'কল', map: 'ম্যাপ', slideArrived: 'স্লাইড করুন: আমি পৌঁছে গেছি', askCode: 'যাত্রীর কাছ থেকে ৪ ডিজিটের কোড নিন', startTrip: 'ট্রিপ শুরু',
    slideDone: 'স্লাইড করুন: ট্রিপ শেষ · {x} নিন', cancelRide: 'রাইড বাতিল', cancelQ: 'রাইড বাতিল করবেন?', cancelSub: 'যাত্রীকে জানানো হবে, রিকোয়েস্ট অন্য ড্রাইভারের কাছে যাবে।', keepRide: 'রাখুন', couldNotUpdate: 'হয়নি',
    customerOffer: 'যাত্রী দিতে চান', agreeAt: '{x} তেই যাব', orYourFare: 'অথবা আপনার ভাড়া দিন', fareLimit: 'ভাড়ার সীমা: {x}', sendFareX: 'ভাড়া পাঠান · {x}',
    passenger: 'যাত্রী', pickupPlace: 'ওঠার জায়গা', dropPlace: 'নামার জায়গা', aboutMin: 'প্রায় {n} মিনিট', yourFare: 'আপনার ভাড়া', fareEg: 'যেমন ২০০', sendFare: 'ভাড়া জানান',
    fareSent: 'ভাড়া {x} জানানো হয়েছে', waitAnswer: 'যাত্রীর উত্তরের অপেক্ষা · আর {n} সেকেন্ড', timeUp: 'সময় শেষ। আবার পাঠান, নইলে যাত্রী দেখবে না।', withdraw: 'ফিরিয়ে নিন', resendFare: 'আবার পাঠান',
    answerIn: '{n} সেকেন্ডের মধ্যে জানান', lateOk: 'সময় শেষ, তবু জানাতে পারবেন', sendFail: 'পাঠানো যায়নি', newRequest: 'নতুন রিকোয়েস্ট', km: 'কিমি',
    // leaderboard
    topEarn: 'আজকের সেরা আয়', topTrips: 'আজকের সেরা ট্রিপ', you: 'আপনি', noRank: 'আজ এখনো কোনো রাইড শেষ হয়নি।', trips: 'ট্রিপ',
    // earnings
    earnTitle: 'আয়', ridesDone: '{n}টি রাইড সম্পন্ন', days7: '৭ দিন', allTime: 'মোট আয়', rides: 'রাইড', commissionPay: 'কমিশন জমা দিতে হবে',
    commissionNote: 'যাত্রী আপনাকে নগদ দেয়। পরের সেটেলমেন্টে কমিশন জমা দিন।', recentRides: 'সাম্প্রতিক রাইড', noRides: 'শেষ হওয়া রাইড এখানে দেখাবে।', pickup: 'ওঠার জায়গা', dropoff: 'নামার জায়গা', commission: 'কমিশন',
    // account
    docsCard: 'কাগজপত্র', docsCardSub: 'NID, ছবি, লাইসেন্স, গাড়ির কাগজ · {n}/৫ জমা', vehicle: 'গাড়ি', payout: 'পেআউট', setUp: 'ঠিক করুন', chatAdmin: 'অ্যাডমিনের সাথে চ্যাট', logout: 'লগ আউট',
    ratings: 'রেটিং', notSubmitted: 'জমা হয়নি', approved: 'অনুমোদিত', pendingS: 'রিভিউয়ে আছে', rejectedS: 'বাতিল',
    // documents
    myDocs: 'আমার কাগজপত্র', yourVehicle: 'আপনার গাড়ি', plate: 'গাড়ির নম্বর প্লেট', plateEg: 'যেমন ঢাকা মেট্রো-থ ১১-১২৩৪', model: 'গাড়ির মডেল (ঐচ্ছিক)', homeAddr: 'বাড়ির ঠিকানা', emergency: 'জরুরি যোগাযোগের ফোন', payoutNo: 'বিকাশ / নগদ নম্বর (পেআউটের জন্য)',
    docsTitle: 'কাগজপত্র', tapPhoto: 'ঘরে চাপ দিয়ে ছবি তুলুন', nidFront: 'NID সামনে', nidBack: 'NID পেছনে', selfie: 'আপনার ছবি', license: 'ড্রাইভিং লাইসেন্স', vehiclePapers: 'গাড়ির কাগজ',
    submittedTile: 'জমা হয়েছে', snapTile: 'ছবি তুলুন', remaining: 'বাকি আছে: {x}', allDone: 'সব কাগজ জমা হয়েছে। এখন রিভিউয়ে পাঠান।', save: 'সংরক্ষণ করুন', sendReview: 'রিভিউয়ের জন্য পাঠান', sendAgain: 'আবার রিভিউয়ে পাঠান', lockedNote: 'জমা দেওয়ার পর কাগজ আর বদলানো যাবে না।',
    saved: 'সংরক্ষণ হয়েছে', savedSub: 'আপনার প্রোফাইল আপডেট হয়েছে।', sentReview: 'রিভিউয়ে পাঠানো হয়েছে', sentReviewSub: 'আমরা শীঘ্রই কাগজ দেখে জানাব।', couldNotSave: 'সংরক্ষণ হয়নি', couldNotLoad: 'লোড হয়নি',
    addPhoto: 'ছবি যোগ করুন', whereIsPhoto: 'ছবিটি কোথা থেকে নেবেন?', takePhoto: 'ছবি তুলুন', gallery: 'গ্যালারি', cancel: 'বাতিল', uploadFail: 'আপলোড হয়নি',
    supportTitle: 'খাবার লাগবে অ্যাডমিন', supportSub: 'সাধারণত কয়েক মিনিটে উত্তর দেয়',
    s1: 'পেমেন্টের প্রশ্ন', s2: 'কমিশন জমা', s3: 'অ্যাপে সমস্যা', s4: 'অ্যাকাউন্ট বা কাগজ',
    // v2 design
    stepOf: 'ধাপ {a}/{b}', chooseVehicle: 'কোন গাড়ি চালাবেন?', vehicleWarn: 'ভালো করে বেছে নিন। এটা একবারই ঠিক হয়, পরে অ্যাপ থেকে বদলানো যায় না। শুধু অ্যাডমিন বদলাতে পারে।', confirmVehicle: '{x} নিশ্চিত করে এগিয়ে যান',
    ruleNid: 'এই গাড়িতে গাড়ির কাগজ বা গ্যারান্টার লাগবে না। শুধু আপনার NID কার্ড, সামনে ও পেছনে।', ruleFull: 'এই গাড়িতে NID, আপনার ছবি, ড্রাইভিং লাইসেন্স ও গাড়ির কাগজ লাগবে।',
    submitApproval: 'অনুমোদনের জন্য পাঠান', afterSubmit: 'পাঠানোর পর অ্যাডমিন অনুমোদন না দেওয়া পর্যন্ত আপনি অফলাইন থাকবেন।', yourDocs: 'আপনার কাগজপত্র',
    goBtn: 'GO', youOffline: 'আপনি অফলাইন', tapGo: 'রাইড রিকোয়েস্ট পেতে GO চাপুন', youOnline: 'আপনি অনলাইন', goOffline: 'অফলাইন হই', goLocked: 'এখনো অনলাইন হওয়া যাবে না', goLockedSub: 'অ্যাডমিন কাগজ অনুমোদন করলে GO চালু হবে',
    kycCard: 'কাগজপত্র সম্পন্ন করুন', sentOf: '{a}/{b} জমা', stillNeeded: 'বাকি আছে: {x}', uploadDocs: 'কাগজ আপলোড করুন', docsWaiting: 'কাগজ পাঠানো হয়েছে। অনুমোদনের অপেক্ষা।', docsWaitingSub: 'অ্যাডমিন অনুমোদন না দেওয়া পর্যন্ত আপনি অফলাইন থাকবেন। অনুমোদন হলে এখানে ও নোটিফিকেশনে জানাব।',
    vehicleLockedTitle: 'গাড়ির ধরন', vehicleLockedSub: 'রেজিস্ট্রেশনের সময় ঠিক হয়েছে। বদলাতে অ্যাডমিনকে বলুন।', lockedChip: 'লক', yourPhoto: 'আপনার ছবি', photoHint: 'যাত্রী রাইড নেওয়ার সময় আপনার ছবি দেখবে। ক্যামেরায় চাপ দিয়ে ছবি তুলুন বা বাছুন।', plateNeeded: 'গাড়ির নম্বর প্লেট', continueBtn: 'এগিয়ে যান',
  },
  en: {
    online: 'Online', offline: 'Offline',
    home: 'Home', leaderboard: 'Leaderboard', earnings: 'Earnings', account: 'Account',
    langName: 'English', langOther: 'বাংলা', language: 'Language',
    loginTitle: 'Driver login', loginSub: 'Log in to start taking rides',
    phone: 'Phone number', password: 'Password', yourPassword: 'Your password', showPw: 'Show password', hidePw: 'Hide password',
    enterPhonePw: 'Enter your phone and password', login: 'Log in', newDriver: 'New driver? Create an account',
    forgot: 'Forgot your password? Ask Khabar Lagbe support to reset it for you.',
    forgotLink: 'Forgot password?', fpTitle: 'Forgot password?', fpSub: 'We will text a code to your phone.', fpNeedPhone: 'Enter the phone number of your account',
    fpSetTitle: 'Set a new password', fpSetSub: 'Enter the code and choose a new password.', fpCode: '6-digit code', fpNewPw: 'New password', fpChange: 'Change password',
    fpNeedCode: 'Enter the 6-digit code from the SMS', fpNeedPw: 'New password must be at least 6 characters', fpDone: 'Password changed', fpDoneSub: 'You can log in with your new password.', fpBack: 'Back to login',
    wrongApp: 'This app is for drivers only.',
    regTitle: 'Become a driver', regSub: 'Create your account, then add your vehicle and documents.', verifyTitle: 'Verify your phone', verifySub: 'Enter the 6-digit code we sent.',
    fullName: 'Full name', yourName: 'Your name', pw6: 'At least 6 characters', regNeed: 'Name, phone and a password of 6+ characters are required',
    sendCode: 'Send verification code', verifyCode: 'Verification code', enterCode: 'Enter the 6-digit code from the SMS', verifyCreate: 'Verify and create account',
    resendIn: 'Resend code in', resend: 'Resend code', haveAccount: 'I already have an account',
    finishProfile: 'Finish your profile', docsDone: '{n}/5 documents sent', submitDocs: 'Add now', inReview: 'Your documents are in review', inReviewSub: 'We will tell you as soon as you are approved.',
    rejected: 'Your documents were rejected', fixDocs: 'Fix now',
    todayEarn: 'Earned today', commissionDue: 'Commission due',
    goOnlineHint: 'Switch Online at the top to get ride requests.', needApproval: 'You can go online after your documents are approved.',
    waiting: 'You are online. Waiting for ride requests…', noRequests: 'No requests near you right now. Keep the app open.',
    currentRide: 'Current ride', goPickup: 'GO TO PICKUP', waitPassenger: 'WAITING FOR PASSENGER', tripOn: 'TRIP IN PROGRESS',
    fareCash: 'Fare {x} · cash from passenger', call: 'Call', map: 'Map', slideArrived: 'Slide: I have arrived', askCode: 'Ask the passenger for their 4-digit start code', startTrip: 'Start trip',
    slideDone: 'Slide: trip finished · collect {x}', cancelRide: 'Cancel ride', cancelQ: 'Cancel this ride?', cancelSub: 'The passenger will be told and the request goes back to other drivers.', keepRide: 'Keep ride', couldNotUpdate: 'Could not update',
    customerOffer: 'Passenger offers', agreeAt: 'I will go for {x}', orYourFare: 'Or send your own fare', fareLimit: 'Fare limit: {x}', sendFareX: 'Send fare · {x}',
    passenger: 'Passenger', pickupPlace: 'Pickup', dropPlace: 'Drop-off', aboutMin: 'About {n} min', yourFare: 'Your fare', fareEg: 'e.g. 200', sendFare: 'Send fare',
    fareSent: 'Fare {x} sent', waitAnswer: 'Waiting for the passenger · {n}s left', timeUp: 'Time is up. Send again or the passenger will not see it.', withdraw: 'Withdraw', resendFare: 'Send again',
    answerIn: 'Answer within {n}s', lateOk: 'Time is up, you can still answer', sendFail: 'Could not send', newRequest: 'New request', km: 'km',
    topEarn: 'Top earners today', topTrips: 'Top trips today', you: 'You', noRank: 'No rides have finished today yet.', trips: 'trips',
    earnTitle: 'Earnings', ridesDone: '{n} rides completed', days7: '7 days', allTime: 'All time', rides: 'Rides', commissionPay: 'Commission to pay',
    commissionNote: 'Passengers pay you in cash. Hand in the commission at your next settlement.', recentRides: 'Recent rides', noRides: 'Completed rides will show here.', pickup: 'Pickup', dropoff: 'Drop-off', commission: 'commission',
    docsCard: 'Documents', docsCardSub: 'NID, photo, licence, vehicle papers · {n}/5 sent', vehicle: 'Vehicle', payout: 'Payout', setUp: 'Set up', chatAdmin: 'Chat with admin', logout: 'Log out',
    ratings: 'ratings', notSubmitted: 'Not submitted', approved: 'Approved', pendingS: 'In review', rejectedS: 'Rejected',
    myDocs: 'My documents', yourVehicle: 'Your vehicle', plate: 'Plate number', plateEg: 'e.g. Dhaka Metro-Tha 11-1234', model: 'Vehicle model (optional)', homeAddr: 'Home address', emergency: 'Emergency contact phone', payoutNo: 'bKash / Nagad number for payouts',
    docsTitle: 'Documents', tapPhoto: 'Tap a tile to add a photo', nidFront: 'NID front', nidBack: 'NID back', selfie: 'Your photo', license: 'Driving licence', vehiclePapers: 'Vehicle papers',
    submittedTile: 'Sent', snapTile: 'Take photo', remaining: 'Still needed: {x}', allDone: 'All documents are in. Send them for review.', save: 'Save changes', sendReview: 'Send for review', sendAgain: 'Send again for review', lockedNote: 'After you send, documents cannot be changed.',
    saved: 'Saved', savedSub: 'Your profile is updated.', sentReview: 'Sent for review', sentReviewSub: 'We will check your documents soon.', couldNotSave: 'Could not save', couldNotLoad: 'Could not load',
    addPhoto: 'Add photo', whereIsPhoto: 'Where is the photo?', takePhoto: 'Take photo', gallery: 'Gallery', cancel: 'Cancel', uploadFail: 'Could not upload',
    supportTitle: 'Khabar Lagbe Admin', supportSub: 'Usually replies in a few minutes',
    s1: 'Payment question', s2: 'Commission hand-in', s3: 'App problem', s4: 'Account or documents',
    // v2 design
    stepOf: 'Step {a} of {b}', chooseVehicle: 'Which vehicle will you drive?', vehicleWarn: 'Choose carefully. This is set once and cannot be changed in the app. Only Khabar Lagbe admin can change it.', confirmVehicle: 'Confirm {x} and continue',
    ruleNid: 'This vehicle needs no vehicle papers and no guarantor. Only your NID card, front and back.', ruleFull: 'This vehicle needs your NID, photo, driving licence and vehicle papers.',
    submitApproval: 'Submit for approval', afterSubmit: 'After you submit, you stay offline until admin approves.', yourDocs: 'Your documents',
    goBtn: 'GO', youOffline: 'You are offline', tapGo: 'Tap GO to start getting ride requests', youOnline: 'You are online', goOffline: 'Go offline', goLocked: 'You cannot go online yet', goLockedSub: 'GO unlocks after admin approves your documents',
    kycCard: 'Complete your documents', sentOf: '{a} of {b} sent', stillNeeded: 'Still needed: {x}', uploadDocs: 'Upload documents', docsWaiting: 'Documents sent. Waiting for approval.', docsWaitingSub: 'You are offline until admin approves your documents. We will tell you here and by notification.',
    vehicleLockedTitle: 'Vehicle type', vehicleLockedSub: 'Set at sign-up. To change it, contact admin.', lockedChip: 'Locked', yourPhoto: 'Your photo', photoHint: 'Passengers see your photo when you accept their ride. Tap the camera to take or choose one.', plateNeeded: 'Plate number', continueBtn: 'Continue',
  },
};

export function tr(key, vars) {
  const lang = useLang.getState().lang;
  let s = (D[lang] && D[lang][key]) || D.en[key] || key;
  if (vars) for (const k of Object.keys(vars)) s = s.replace(`{${k}}`, nd(vars[k]));
  return s;
}

// Components call useT() so they redraw when the language changes.
export function useT() {
  useLang((s) => s.lang);
  return tr;
}
