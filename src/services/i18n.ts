import { DifficultyTier, Language, LevelMechanic, NotificationCategory } from '../game/types';

export interface Translations {
  brandName: string;
  brandOwner: string;
  tagline: string;
  welcomeTitle: string;
  welcomeSubtitle: string;
  continueWithGoogle: string;
  signingIn: string;
  restoringProgress: string;
  signInError: string;
  retry: string;
  signOut: string;
  signOutConfirmTitle: string;
  signOutConfirmBody: string;
  auth: {
    signInTab: string;
    registerTab: string;
    resetTitle: string;
    resetSubtitle: string;
    emailLabel: string;
    emailPlaceholder: string;
    passwordLabel: string;
    passwordPlaceholder: string;
    confirmPasswordLabel: string;
    confirmPasswordPlaceholder: string;
    playerNameLabel: string;
    playerNamePlaceholder: string;
    signInBtn: string;
    registerBtn: string;
    sendResetBtn: string;
    forgotPassword: string;
    backToSignIn: string;
    orContinueWith: string;
    creatingAccount: string;
    sendingReset: string;
    resetEmailSent: string;
    showPassword: string;
    hidePassword: string;
    retryRestoreBtn: string;
    switchAccountBtn: string;
    invalidEmail: string;
    passwordRequired: string;
    weakPassword: string;
    passwordTooLong: string;
    passwordsMismatch: string;
    invalidCredentials: string;
    emailAlreadyInUse: string;
    accountDisabled: string;
    tooManyRequests: string;
    popupClosed: string;
    popupBlocked: string;
    unauthorizedDomain: string;
    providerDisabled: string;
    accountExistsDifferentProvider: string;
    networkError: string;
    profileAccessDenied: string;
  };
  privacyPolicy: string;
  termsAndConditions: string;
  aboutGame: string;
  play: string;
  continueBtn: string;
  levels: string;
  hints: string;
  coins: string;
  rubiCoins: string;
  levelKeys: string;
  dailyRewards: string;
  dailyChallenge: string;
  weeklyChallenge: string;
  watchAd: string;
  watchAdEarn: string;
  settings: string;
  achievements: string;
  nextLevel: string;
  replay: string;
  home: string;
  restart: string;
  undo: string;
  reset: string;
  pause: string;
  resume: string;
  mainMenu: string;
  levelMap: string;
  profile: string;
  rewardsShop: string;
  wallet: string;
  rewardCenter: string;
  storeTitle: string;
  transactionHistory: string;
  noTransactions: string;
  currencyPolicyTitle: string;
  bonusVault: string;
  bonusVaultSubtitle: string;
  quickJumpLabel: string;
  jumpGo: string;
  unlockWithKey: string;
  unlockShortcutConfirm: string;
  needLevelKey: string;
  freeToPlayBanner: string;
  howToPlay: string;
  howToPlayTitle: string;
  howToPlaySteps: string[];
  adDisclosureTitle: string;
  adDisclosureOptInNote: string;
  adDailyRemaining: string;
  adDailyCapReached: string;
  adStartWatch: string;
  adLoading: string;
  adUnavailableWebTitle: string;
  adUnavailableWebBody: string;
  adTrackCoinsTitle: string;
  adTrackCoinsDesc: string;
  adTrackHintTitle: string;
  adTrackHintDesc: string;
  adTrackKeyTitle: string;
  adTrackKeyDesc: string;
  playBillingSectionTitle: string;
  playBillingWebNotice: string;
  playBillingUnavailableBtn: string;
  playBillingPending: string;
  playBillingVerifying: string;
  playBillingCancelled: string;
  restorePurchases: string;
  restorePurchasesSuccess: string;
  restorePurchasesEmpty: string;
  ownedBadge: string;
  adFreeActiveBadge: string;
  boardThemesTitle: string;
  themeActiveLabel: string;
  themeLockedLabel: string;
  subscriptionComingSoonTitle: string;
  language: string;
  soundEffects: string;
  soundVolume: string;
  backgroundMusic: string;
  musicVolume: string;
  hapticFeedback: string;
  notifications: string;
  notificationsMaster: string;
  notificationInbox: string;
  unreadCountLabel: string;
  markAllRead: string;
  clearHistory: string;
  clearHistoryConfirmTitle: string;
  clearHistoryConfirmBody: string;
  noNotifications: string;
  openAction: string;
  permissionBenefitTitle: string;
  permissionBenefitBody: string;
  enableNotificationsBtn: string;
  notNowBtn: string;
  permissionBlockedNotice: string;
  categoryLabels: Record<NotificationCategory, string>;
  on: string;
  off: string;
  level: string;
  chapter: string;
  pairs: string;
  moves: string;
  boardFill: string;
  time: string;
  stars: string;
  locked: string;
  completed: string;
  claim: string;
  claimed: string;
  claimChest: string;
  dayStreak: string;
  day: string;
  congratsHeadline: string;
  congratsSubline: string;
  coinsCollectedLabel: string;
  bestMovesLabel: string;
  starsEarnedLabel: string;
  levelFailed: string;
  outOfMoves: string;
  timeExpired: string;
  tryAgain: string;
  extraMoves: '+5 Moves' | string;
  freeHintAd: string;
  basicHint: string;
  revealPair: string;
  removeWrong: string;
  insufficientCoins: string;
  adRewardSuccess: string;
  adCancelled: string;
  adFailedOffline: string;
  adSponsorTitle: string;
  adClaimReward: string;
  adCloseEarly: string;
  tripleCoinsTitle: string;
  tripleCoinsSubtitle: string;
  tripleCoinsNormalLabel: string;
  tripleCoinsBonusLabel: string;
  tripleCoinsTotalLabel: string;
  watchAdTripleCoins: string;
  tripleCoinsClaimed: string;
  tripleCoinsAlreadyClaimed: string;
  tripleCoinsSuccessTitle: string;
  unlockSpendTitle: string;
  unlockSpendSubtitle: string;
  unlockSpendCostLabel: string;
  unlockSpendBalanceLabel: string;
  unlockSpendFreeNote: string;
  watchAdUnlockBtn: string;
  unlockSpendOneTimeNote: string;
  unlockSpendInsufficient: string;
  unlockSpendSuccess: string;
  reviewUtilityLabel: string;
  resetUtilityLabel: string;
  nothingToReset: string;
  nothingToReview: string;
  interstitialTitle: string;
  interstitialContinue: string;
  playerNickname: string;
  saveChanges: string;
  back: string;
  close: string;
  ok: string;
  cancel: string;
  confirm: string;
  sequenceHint: string;
  invalidMoveObstacle: string;
  invalidMoveLocked: string;
  invalidMoveOneWay: string;
  invalidMoveCross: string;
  invalidMoveGate: string;
  invalidMoveSpiralFrozen: string;
  invalidMoveChainLocked: string;
  invalidMoveLava: string;
  invalidMoveMagicKey: string;
  invalidMoveCrystalCage: string;
  spiralIceBroken: string;
  chainCutSuccess: string;
  lavaCooled: string;
  magicKeyCollected: string;
  crystalCageBroken: string;
  treasureChestOpened: string;
  spiralMechanicHint: string;
  chainMechanicHint: string;
  chapterCompleteTitle: string;
  nextWorldUnlocked: string;
  signatureGemsLabel: string;
  enterNextChapter: string;
  fullBoardRequired: string;
  bonusCrystalFound: string;
  validationTitles: {
    selectLevel: string;
    fillColumns: string;
    completeSpaces: string;
    invalidMove: string;
    noMoves: string;
    selectCrystals: string;
    networkError: string;
    loginRequired: string;
    rewardGranted: string;
    warning: string;
  };
  validationMessages: {
    selectLevel: string;
    fillColumns: string;
    completeSpaces: string;
    invalidMove: string;
    noMoves: string;
    selectCrystals: string;
    networkError: string;
    loginRequired: string;
  };
  allChapters: string;
  completedLevels: string;
  totalStars: string;
  feedbackTitle: string;
  feedbackQuestion: string;
  rateUs: string;
  sendFeedback: string;
  maybeLater: string;
  feedbackPlaceholder: string;
  submitFeedback: string;
  feedbackThanks: string;
  difficultyLabels: Record<DifficultyTier, string>;
  mechanicLabels: Record<LevelMechanic, string>;
  tutorialHint: string;
}

const EN: Translations = {
  brandName: 'RUBI MINE',
  brandOwner: 'RUBI TECH PARK',
  tagline: 'DIG. MATCH. WIN.',
  welcomeTitle: 'Welcome to RUBI MINE',
  welcomeSubtitle:
    'Sign in or create an account to explore 1,000 crystal puzzles, earn RUBI COINS, and save your progress securely across devices.',
  continueWithGoogle: 'Continue with Google',
  signingIn: 'Signing in...',
  restoringProgress: 'Restoring your RUBI MINE progress...',
  signInError: 'Sign-in could not be completed. Please check your connection and try again.',
  retry: 'Try Again',
  signOut: 'Sign Out',
  signOutConfirmTitle: 'Sign Out of RUBI MINE?',
  signOutConfirmBody:
    'Your 1,000-level progress, stars, keys, and RUBI COINS are synced safely to your account.',
  auth: {
    signInTab: 'Sign In',
    registerTab: 'Create Account',
    resetTitle: 'Reset Password',
    resetSubtitle: 'Enter your account email and we will send you a password reset link.',
    emailLabel: 'Email Address',
    emailPlaceholder: 'you@example.com',
    passwordLabel: 'Password',
    passwordPlaceholder: 'Enter your password',
    confirmPasswordLabel: 'Confirm Password',
    confirmPasswordPlaceholder: 'Re-enter your password',
    playerNameLabel: 'Player Name',
    playerNamePlaceholder: 'Crystal Miner',
    signInBtn: 'Sign In',
    registerBtn: 'Create Account',
    sendResetBtn: 'Send Reset Link',
    forgotPassword: 'Forgot password?',
    backToSignIn: 'Back to Sign In',
    orContinueWith: 'or',
    creatingAccount: 'Creating account...',
    sendingReset: 'Sending reset link...',
    resetEmailSent: 'If an account exists for that email, a password reset link has been sent. Check your inbox and spam folder.',
    showPassword: 'Show password',
    hidePassword: 'Hide password',
    retryRestoreBtn: 'Retry Loading Account',
    switchAccountBtn: 'Sign Out & Switch Account',
    invalidEmail: 'Please enter a valid email address.',
    passwordRequired: 'Please enter your password.',
    weakPassword: 'Password must be at least 6 characters long.',
    passwordTooLong: 'Password must be 128 characters or fewer.',
    passwordsMismatch: 'Passwords do not match.',
    invalidCredentials: 'Incorrect email or password. Please check your credentials and try again.',
    emailAlreadyInUse: 'An account with this email already exists. Please sign in instead.',
    accountDisabled: 'This account has been disabled. Please contact support.',
    tooManyRequests: 'Too many login attempts. Please wait a moment and try again.',
    popupClosed: 'Google sign-in popup was closed before finishing. Please try again.',
    popupBlocked: 'Popup was blocked by your browser. Allow popups or sign in with Email & Password.',
    unauthorizedDomain: 'This domain is not yet authorized in Firebase Authentication settings.',
    providerDisabled: 'This sign-in method is currently disabled in Firebase Console.',
    accountExistsDifferentProvider: 'An account with this email already exists using a different sign-in method.',
    networkError: 'Network connection failed. Please check your internet and try again.',
    profileAccessDenied: 'Could not load your saved game profile due to account permissions. Please retry or sign in again.',
  },
  privacyPolicy: 'Privacy Policy',
  termsAndConditions: 'Terms and Conditions',
  aboutGame: 'About RUBI MINE',
  play: 'PLAY',
  continueBtn: 'Continue Playing',
  levels: 'Levels',
  hints: 'Boosters',
  coins: 'Coins',
  rubiCoins: 'RUBI COINS',
  levelKeys: 'Level Keys',
  dailyRewards: 'Daily Reward',
  dailyChallenge: 'Daily Puzzle',
  weeklyChallenge: 'Weekly Challenge',
  watchAd: 'Watch Ad',
  watchAdEarn: 'WATCH AD & EARN 10 COINS',
  settings: 'Settings',
  achievements: 'Achievements',
  nextLevel: 'NEXT LEVEL',
  replay: 'REPLAY',
  home: 'HOME',
  restart: 'Restart',
  undo: 'Undo',
  reset: 'Reset',
  pause: 'Pause',
  resume: 'Resume',
  mainMenu: 'Home',
  levelMap: 'Level Map',
  profile: 'Profile',
  rewardsShop: 'Rewards & Store',
  wallet: 'RUBI Wallet',
  rewardCenter: 'Reward Center',
  storeTitle: 'Store & Boosters',
  transactionHistory: 'Transaction History',
  noTransactions: 'No coin transactions recorded yet.',
  currencyPolicyTitle: 'Virtual Currency Policy',
  bonusVault: 'Bonus Vault',
  bonusVaultSubtitle: '20 optional masterwork puzzles unlockable with earned Level Keys or the Bonus Pack.',
  quickJumpLabel: 'Jump to Level (1–1000)',
  jumpGo: 'Go',
  unlockWithKey: 'Unlock (1 Key)',
  unlockShortcutConfirm: 'Use 1 Level Key to open this optional puzzle now?',
  needLevelKey: 'You need 1 Level Key. Earn free keys from Achievements, RUBI COINS, or 3 Rewarded Ads.',
  freeToPlayBanner: 'All 1,000 campaign levels are 100% playable free through gameplay progression.',
  howToPlay: 'How to Play',
  howToPlayTitle: 'How to Play RUBI MINE',
  howToPlaySteps: [
    'Drag from any glowing crystal to its matching color twin to forge an energy conduit.',
    'Paths cannot cross each other or pass through stone obstacles.',
    'Watch for special tiles as you advance: Warp Portals, Locked Gates, Sequence Numbers, One-Way Arrows, and Prism Relays.',
    'Complete levels to earn stars, RUBI COINS, and chapter chests. All 1,000 levels can be completed for free.',
  ],
  adDisclosureTitle: 'Optional Google AdMob Rewarded Ad',
  adDisclosureOptInNote:
    'Rewarded ads are completely optional. Rewards are credited only after the Google AdMob SDK confirms full ad completion.',
  adDailyRemaining: 'Daily rewarded ads remaining',
  adDailyCapReached: 'Daily rewarded ad limit reached. Come back tomorrow or keep playing levels to earn RUBI COINS.',
  adStartWatch: 'Watch AdMob Video',
  adLoading: 'Loading Google AdMob rewarded video...',
  adUnavailableWebTitle: 'Android AdMob SDK Required',
  adUnavailableWebBody:
    'Live Google AdMob rewarded ads run inside the signed Android app via Google Mobile Ads SDK. Web preview never simulates fake ads or grants unverified ad rewards.',
  adTrackCoinsTitle: 'Earn +10 RUBI COINS',
  adTrackCoinsDesc: '1 completed AdMob rewarded ad grants 10 RUBI COINS.',
  adTrackHintTitle: 'Earn 1 Free Path Hint',
  adTrackHintDesc: '2 completed AdMob rewarded ads grant 1 Path Hint.',
  adTrackKeyTitle: 'Earn 1 Optional Level Key',
  adTrackKeyDesc: '3 completed AdMob rewarded ads grant 1 Level Key.',
  playBillingSectionTitle: 'Google Play Store Packs',
  playBillingWebNotice:
    'Google Play Billing processes real purchases only inside the signed Android Play Store build. All purchases require server-side Google Play verification.',
  playBillingUnavailableBtn: 'Android Play Store Only',
  playBillingPending: 'Purchase pending confirmation from Google Play.',
  playBillingVerifying: 'Verifying purchase with Google Play...',
  playBillingCancelled: 'Purchase cancelled. No charge was made.',
  restorePurchases: 'Restore Purchases',
  restorePurchasesSuccess: 'Eligible permanent purchases were verified and restored.',
  restorePurchasesEmpty: 'No permanent Google Play purchases were found to restore on this account.',
  ownedBadge: 'OWNED',
  adFreeActiveBadge: 'AD-FREE ACTIVE',
  boardThemesTitle: 'Crystal Board Themes',
  themeActiveLabel: 'Active',
  themeLockedLabel: 'Theme Pack',
  subscriptionComingSoonTitle: 'Future Subscriptions (Not Active Yet)',
  language: 'Language',
  soundEffects: 'Sound Effects',
  soundVolume: 'Sound Volume',
  backgroundMusic: 'Background Music',
  musicVolume: 'Music Volume',
  hapticFeedback: 'Vibration',
  notifications: 'Notifications',
  notificationsMaster: 'Push & In-App Notifications',
  notificationInbox: 'Notifications',
  unreadCountLabel: 'unread',
  markAllRead: 'Mark All Read',
  clearHistory: 'Clear History',
  clearHistoryConfirmTitle: 'Clear Notification History?',
  clearHistoryConfirmBody:
    'Dismissed notifications will be removed from your inbox. You can adjust alert categories anytime in Settings.',
  noNotifications: 'You are all caught up. No announcements yet.',
  openAction: 'Open',
  permissionBenefitTitle: 'Stay Updated with RUBI MINE',
  permissionBenefitBody:
    'Receive timely alerts for new crystal mine levels, bonus coin events, and new releases from RUBI TECH PARK. You control every category anytime.',
  enableNotificationsBtn: 'Allow Notifications',
  notNowBtn: 'Not Now',
  permissionBlockedNotice:
    'Browser or Android system notifications are blocked. Enable them in device settings to receive push alerts.',
  categoryLabels: {
    game_updates: 'Game Updates',
    new_games: 'New Games from RUBI TECH PARK',
    new_apps: 'New Mobile Applications',
    new_websites: 'New Website Launches',
    offers: 'Special Offers & Promotions',
    announcements: 'Important Announcements',
  },
  on: 'ON',
  off: 'OFF',
  level: 'Level',
  chapter: 'Chapter',
  pairs: 'Pairs',
  moves: 'Moves',
  boardFill: 'Board',
  time: 'Time',
  stars: 'Stars',
  locked: 'Locked',
  completed: 'Completed',
  claim: 'Claim',
  claimed: 'Claimed',
  claimChest: 'Open Treasure Chest',
  dayStreak: 'Day Streak',
  day: 'Day',
  congratsHeadline: 'LEVEL COMPLETED!',
  congratsSubline: 'RUBY CRYSTAL FUSED!',
  coinsCollectedLabel: 'Coins Collected',
  bestMovesLabel: 'Best Moves',
  starsEarnedLabel: 'Stars Earned',
  levelFailed: 'Challenge Incomplete',
  outOfMoves: 'Out of Moves',
  timeExpired: 'Time Expired',
  tryAgain: 'Try Again',
  extraMoves: '+5 Moves',
  freeHintAd: 'Ad Hint (2 Ads)',
  basicHint: 'Path Hint',
  revealPair: 'Reveal Pair',
  removeWrong: 'Clear Errors',
  insufficientCoins: 'Not enough RUBI COINS. Clear levels, claim daily rewards, or complete achievements to earn more.',
  adRewardSuccess: 'Verified reward credited to your RUBI MINE account.',
  adCancelled: 'Ad closed before completion. No reward was granted.',
  adFailedOffline: 'No internet connection. AdMob rewards require an active connection.',
  adSponsorTitle: 'Google AdMob Rewarded Ad',
  adClaimReward: 'Claim Reward',
  adCloseEarly: 'Close',
  tripleCoinsTitle: 'TRIPLE YOUR COINS!',
  tripleCoinsSubtitle: 'Watch an Ad and get 3X Coins!',
  tripleCoinsNormalLabel: 'Normal',
  tripleCoinsBonusLabel: 'Bonus',
  tripleCoinsTotalLabel: '3X Total',
  watchAdTripleCoins: 'WATCH AD – GET 3X COINS',
  tripleCoinsClaimed: '3X REWARD CLAIMED!',
  tripleCoinsAlreadyClaimed: '3X reward already claimed for this level.',
  tripleCoinsSuccessTitle: '3X Coins Unlocked!',
  unlockSpendTitle: 'Unlock with Rewarded Ad',
  unlockSpendSubtitle: 'Watch one quick ad to unlock this single transaction.',
  unlockSpendCostLabel: 'Required Coins',
  unlockSpendBalanceLabel: 'Your Balance',
  unlockSpendFreeNote: '0 Coins (Free Utility)',
  watchAdUnlockBtn: 'WATCH AD & UNLOCK',
  unlockSpendOneTimeNote: 'One completed ad unlocks this single action only. Coins are deducted only after the ad finishes.',
  unlockSpendInsufficient: 'Not enough RUBI COINS for this feature. Earn more coins first.',
  unlockSpendSuccess: 'Unlocked! Transaction completed.',
  reviewUtilityLabel: 'Review & Clear Errors',
  resetUtilityLabel: 'Reset Board',
  nothingToReset: 'Board is already empty — nothing to reset.',
  nothingToReview: 'Draw a path first to review and clear errors.',
  interstitialTitle: 'Crystal Intermission',
  interstitialContinue: 'Continue Mining',
  playerNickname: 'Player Nickname',
  saveChanges: 'Save',
  back: 'Back',
  close: 'Close',
  ok: 'OK',
  cancel: 'Cancel',
  confirm: 'Confirm',
  sequenceHint: 'Connect numbered crystals in order (1 → 2)',
  invalidMoveObstacle: 'Blocked by stone crystal obstacle',
  invalidMoveLocked: 'Locked gate — connect Pair 1 first',
  invalidMoveOneWay: 'One-way conduit — follow the arrow direction',
  invalidMoveCross: 'Paths cannot cross each other',
  invalidMoveGate: 'Tide gate is closed — complete another pair to shift it',
  invalidMoveSpiralFrozen: 'Frozen in ice! Trace the glowing spiral waypoints (1 → 2 → 3) around it first.',
  invalidMoveChainLocked: 'Chained gem! Route the activator crystal through the Chain Cutter first.',
  invalidMoveLava: 'Molten lava blocks this tile — complete Pair 1 to cool it.',
  invalidMoveMagicKey: 'Vault door sealed — collect the Magic Key on the board first.',
  invalidMoveCrystalCage: 'Crystal Cage sealed — connect the prerequisite crystal pairs first.',
  spiralIceBroken: 'Spiral surge! Frozen gem ice shattered!',
  chainCutSuccess: 'Chain Cutter activated! Metallic chains severed!',
  lavaCooled: 'Lava cooled into solid stone!',
  magicKeyCollected: 'Magic Key collected! Vault door unlocked!',
  crystalCageBroken: 'Crystal Cage shattered!',
  treasureChestOpened: 'Treasure Chest opened! +10 Bonus Coins!',
  spiralMechanicHint: 'Trace the numbered spiral waypoints (1 → 2 → 3) around the frozen gem to shatter its ice.',
  chainMechanicHint: 'Guide the glowing path through the Chain Cutter blades to sever the locked gem’s chains.',
  chapterCompleteTitle: 'CHAPTER COMPLETED!',
  nextWorldUnlocked: 'Next World Unlocked',
  signatureGemsLabel: 'Signature Gems',
  enterNextChapter: 'ENTER NEXT CHAPTER',
  fullBoardRequired: 'Complete all empty spaces on the board to finish this level.',
  bonusCrystalFound: 'Hidden Bonus Crystal collected (+5 Coins)',
  validationTitles: {
    selectLevel: 'Select a Level',
    fillColumns: 'Fill Empty Columns',
    completeSpaces: 'Complete All Empty Spaces',
    invalidMove: 'Invalid Move',
    noMoves: 'No Moves Available',
    selectCrystals: 'Select Matching Crystals',
    networkError: 'Network Error',
    loginRequired: 'Login Required',
    rewardGranted: 'Reward Unlocked',
    warning: 'Attention',
  },
  validationMessages: {
    selectLevel: 'Please select an unlocked level to start mining.',
    fillColumns: 'Fill the empty columns before completing this puzzle.',
    completeSpaces: 'Complete all empty spaces across the crystal grid to unlock victory.',
    invalidMove: 'Invalid move — crystal paths cannot cross obstacles or other paths.',
    noMoves: 'No moves available on the current path. Undo a step or reset the board.',
    selectCrystals: 'Select matching crystals of the same color to forge a valid link.',
    networkError: 'Network error detected. Check your internet connection and try again.',
    loginRequired: 'Google Sign-In is required to save your RUBI MINE progress.',
  },
  allChapters: '100 Chapters · 1,000 Levels',
  completedLevels: 'Levels Cleared',
  totalStars: 'Total Stars',
  feedbackTitle: 'Rate Your Adventure',
  feedbackQuestion: 'Enjoying RUBI MINE?',
  rateUs: 'Rate Us ⭐',
  sendFeedback: 'Send Feedback',
  maybeLater: 'Maybe Later',
  feedbackPlaceholder: 'Share what you love or suggest a new puzzle idea...',
  submitFeedback: 'Submit Feedback',
  feedbackThanks: 'Thank you for your feedback!',
  difficultyLabels: {
    Beginner: 'Beginner',
    Easy: 'Easy',
    Medium: 'Medium',
    Hard: 'Hard',
    Expert: 'Expert',
    Master: 'Master',
  },
  mechanicLabels: {
    basic: 'Crystal Linking',
    full_board: 'Full Board Fill',
    obstacles: 'Stone Obstacles',
    locked_tiles: 'Locked Gates',
    portals: 'Warp Portals',
    sequence: 'Sequence Order',
    one_way: 'One-Way Conduits',
    move_limit: 'Move Budget',
    shifting_gates: 'Shifting Tide Gates',
    bonus_crystal: 'Bonus Crystal',
    prism_switch: 'Prism Relay',
    timed: 'Timed Trial',
    spiral_frozen: 'Spiral Frozen Gem',
    chain_lock: 'Chain Lock & Cutter',
    lava_block: 'Lava Block',
    magic_key: 'Magic Key & Door',
    crystal_cage: 'Crystal Cage',
    treasure_chest: 'Treasure Chest',
  },
  tutorialHint: 'Drag from any crystal to its matching twin without crossing paths.',
};

const TA: Translations = {
  brandName: 'ரூபி மைன்',
  brandOwner: 'RUBI TECH PARK',
  tagline: 'தோண்டு. இணை. வெல்.',
  welcomeTitle: 'RUBI MINE-க்கு நல்வரவு',
  welcomeSubtitle:
    '1,000 படிகப் புதிர்களை விளையாடவும், உங்கள் முன்னேற்றம் மற்றும் ரூபி காயின்களைப் பாதுகாப்பாகச் சேமிக்கவும் உள்நுழையவும் அல்லது புதிய கணக்கு தொடங்கவும்.',
  continueWithGoogle: 'Google மூலம் தொடரவும்',
  signingIn: 'உள்நுழைகிறது...',
  restoringProgress: 'உங்கள் RUBI MINE தரவு மீட்டெடுக்கப்படுகிறது...',
  signInError: 'உள்நுழைவதில் சிக்கல் ஏற்பட்டது. இணைய இணைப்பைச் சரிபார்த்து மீண்டும் முயற்சிக்கவும்.',
  retry: 'மீண்டும் முயற்சி',
  signOut: 'வெளியேறு (Sign Out)',
  signOutConfirmTitle: 'RUBI MINE-லிருந்து வெளியேறவா?',
  signOutConfirmBody:
    'உங்கள் 1,000 நிலைகள், நட்சத்திரங்கள், சாவிகள் மற்றும் ரூபி காயின்கள் உங்கள் கணக்கில் பாதுகாப்பாகச் சேமிக்கப்பட்டுள்ளன.',
  auth: {
    signInTab: 'உள்நுழை',
    registerTab: 'புதிய கணக்கு',
    resetTitle: 'கடவுச்சொல்லை மீட்டமை',
    resetSubtitle: 'உங்கள் மின்னஞ்சலை உள்ளிடவும்; கடவுச்சொல் மீட்டமைப்பு இணைப்பை அனுப்புவோம்.',
    emailLabel: 'மின்னஞ்சல் முகவரி',
    emailPlaceholder: 'you@example.com',
    passwordLabel: 'கடவுச்சொல்',
    passwordPlaceholder: 'கடவுச்சொல்லை உள்ளிடவும்',
    confirmPasswordLabel: 'கடவுச்சொல்லை உறுதிப்படுத்து',
    confirmPasswordPlaceholder: 'கடவுச்சொல்லை மீண்டும் உள்ளிடவும்',
    playerNameLabel: 'வீரர் பெயர்',
    playerNamePlaceholder: 'படிக வீரர்',
    signInBtn: 'உள்நுழை',
    registerBtn: 'கணக்கு உருவாக்கு',
    sendResetBtn: 'மீட்டமைப்பு இணைப்பை அனுப்பு',
    forgotPassword: 'கடவுச்சொல் மறந்துவிட்டதா?',
    backToSignIn: 'உள்நுழைவுக்குத் திரும்பு',
    orContinueWith: 'அல்லது',
    creatingAccount: 'கணக்கு உருவாக்கப்படுகிறது...',
    sendingReset: 'இணைப்பு அனுப்பப்படுகிறது...',
    resetEmailSent: 'அந்த மின்னஞ்சலில் கணக்கு இருந்தால், கடவுச்சொல் மீட்டமைப்பு இணைப்பு அனுப்பப்பட்டுள்ளது. இன்பாக்ஸ் மற்றும் ஸ்பேம் கோப்புறையைப் பார்க்கவும்.',
    showPassword: 'கடவுச்சொல்லைக் காட்டு',
    hidePassword: 'கடவுச்சொல்லை மறை',
    retryRestoreBtn: 'கணக்கை மீண்டும் ஏற்று',
    switchAccountBtn: 'வெளியேறி வேறு கணக்கிற்கு மாறு',
    invalidEmail: 'சரியான மின்னஞ்சல் முகவரியை உள்ளிடவும்.',
    passwordRequired: 'தயவுசெய்து கடவுச்சொல்லை உள்ளிடவும்.',
    weakPassword: 'கடவுச்சொல் குறைந்தது 6 எழுத்துகள் இருக்க வேண்டும்.',
    passwordTooLong: 'கடவுச்சொல் 128 எழுத்துகளுக்குள் இருக்க வேண்டும்.',
    passwordsMismatch: 'கடவுச்சொற்கள் பொருந்தவில்லை.',
    invalidCredentials: 'மின்னஞ்சல் அல்லது கடவுச்சொல் தவறானது. சரிபார்த்து மீண்டும் முயற்சிக்கவும்.',
    emailAlreadyInUse: 'இந்த மின்னஞ்சலில் ஏற்கனவே கணக்கு உள்ளது. தயவுசெய்து உள்நுழையவும்.',
    accountDisabled: 'இந்தக் கணக்கு முடக்கப்பட்டுள்ளது.',
    tooManyRequests: 'அதிக முயற்சிகள். சற்று காத்திருந்து மீண்டும் முயற்சிக்கவும்.',
    popupClosed: 'Google உள்நுழைவு சாளரம் மூடப்பட்டது. மீண்டும் முயற்சிக்கவும்.',
    popupBlocked: 'உலாவி popup சாளரத்தைத் தடுத்தது. Popup-ஐ அனுமதிக்கவும் அல்லது மின்னஞ்சல் மூலம் உள்நுழையவும்.',
    unauthorizedDomain: 'இந்த இணைய முகவரி Firebase அமைப்புகளில் அனுமதிக்கப்படவில்லை.',
    providerDisabled: 'இந்த உள்நுழைவு முறை Firebase Console-இல் இயக்கப்படவில்லை.',
    accountExistsDifferentProvider: 'இந்த மின்னஞ்சல் வேறு உள்நுழைவு முறையில் ஏற்கனவே பதிவு செய்யப்பட்டுள்ளது.',
    networkError: 'இணைய இணைப்பு தோல்வியடைந்தது. இணைப்பைச் சரிபார்த்து மீண்டும் முயற்சிக்கவும்.',
    profileAccessDenied: 'உங்கள் கணக்குத் தரவை ஏற்ற முடியவில்லை. மீண்டும் முயற்சிக்கவும் அல்லது மீண்டும் உள்நுழையவும்.',
  },
  privacyPolicy: 'தனியுரிமைக் கொள்கை',
  termsAndConditions: 'விதிமுறைகள் மற்றும் நிபந்தனைகள்',
  aboutGame: 'RUBI MINE பற்றி',
  play: 'விளையாடு',
  continueBtn: 'தொடர்ந்து விளையாடு',
  levels: 'நிலைகள்',
  hints: 'பூஸ்டர்கள்',
  coins: 'காயின்கள்',
  rubiCoins: 'ரூபி காயின்கள்',
  levelKeys: 'நிலை சாவிகள்',
  dailyRewards: 'தினசரி பரிசு',
  dailyChallenge: 'தினசரி புதிர்',
  weeklyChallenge: 'வாராந்திர சவால்',
  watchAd: 'விளம்பரம் பார்க்க',
  watchAdEarn: 'விளம்பரம் பார்த்து 10 காயின்கள் பெறவும்',
  settings: 'அமைப்புகள்',
  achievements: 'சாதனைகள்',
  nextLevel: 'அடுத்த நிலை',
  replay: 'மீண்டும் விளையாடு',
  home: 'முகப்பு',
  restart: 'மீண்டும் தொடங்கு',
  undo: 'பின்செல்',
  reset: 'அழி',
  pause: 'நிறுத்து',
  resume: 'தொடர்',
  mainMenu: 'முகப்பு',
  levelMap: 'நிலைப் பட்டியல்',
  profile: 'சுயவிவரம்',
  rewardsShop: 'பரிசுகள் & கடை',
  wallet: 'ரூபி வாலட்',
  rewardCenter: 'பரிசு மையம்',
  storeTitle: 'கடை & பூஸ்டர்கள்',
  transactionHistory: 'பரிவர்த்தனை வரலாறு',
  noTransactions: 'காயின் பரிவர்த்தனைகள் எதுவும் இல்லை.',
  currencyPolicyTitle: 'மெய்நிகர் நாணயக் கொள்கை',
  bonusVault: 'போனஸ் பெட்டகம்',
  bonusVaultSubtitle: 'நிலை சாவிகள் அல்லது போனஸ் தொகுப்பு மூலம் திறக்கக்கூடிய 20 சிறப்பு புதிர்கள்.',
  quickJumpLabel: 'நிலைக்குச் செல் (1–1000)',
  jumpGo: 'செல்',
  unlockWithKey: 'திற (1 சாவி)',
  unlockShortcutConfirm: 'இந்த விருப்பப் புதிரைத் திறக்க 1 நிலை சாவியைப் பயன்படுத்தவா?',
  needLevelKey: '1 நிலை சாவி தேவை. சாதனைகள், ரூபி காயின்கள் அல்லது 3 பரிசு விளம்பரங்கள் மூலம் பெறலாம்.',
  freeToPlayBanner: 'அனைத்து 1,000 நிலைகளையும் விளையாடி 100% இலவசமாகத் திறக்கலாம்.',
  howToPlay: 'விளையாடும் முறை',
  howToPlayTitle: 'RUBI MINE விளையாடும் முறை',
  howToPlaySteps: [
    'ஒரே நிறமுள்ள இரண்டு படிகங்களை இழுத்து ஆற்றல் பாதையால் இணைக்கவும்.',
    'பாதைகள் ஒன்றையொன்று கடக்கவோ கல் தடைகள் வழியே செல்லவோ கூடாது.',
    'முன்னேறும்போது மாய வாயில்கள், பூட்டிய கதவுகள், வரிசை எண்கள், ஒருவழிப் பாதைகள் மற்றும் பிரிசம் சுவிட்சுகளைக் கவனிக்கவும்.',
    'நிலைகளை முடித்து நட்சத்திரங்கள், ரூபி காயின்கள் மற்றும் அத்தியாயப் பரிசுகளைப் பெறுங்கள். அனைத்து 1,000 நிலைகளும் இலவசம்.',
  ],
  adDisclosureTitle: 'விருப்ப Google AdMob பரிசு விளம்பரம்',
  adDisclosureOptInNote:
    'பரிசு விளம்பரங்கள் முற்றிலும் விருப்பமானவை. Google AdMob SDK முழுமையாக முடிந்ததை உறுதிப்படுத்திய பிறகே பரிசு வழங்கப்படும்.',
  adDailyRemaining: 'இன்றைய மீதமுள்ள பரிசு விளம்பரங்கள்',
  adDailyCapReached: 'இன்றைய பரிசு விளம்பர வரம்பு முடிந்தது. நாளை மீண்டும் முயற்சிக்கவும் அல்லது நிலைகளை விளையாடி காயின்கள் பெறவும்.',
  adStartWatch: 'AdMob வீடியோ பார்க்க',
  adLoading: 'Google AdMob விளம்பரம் ஏற்றப்படுகிறது...',
  adUnavailableWebTitle: 'Android AdMob SDK தேவை',
  adUnavailableWebBody:
    'உண்மையான Google AdMob பரிசு விளம்பரங்கள் Android செயலியில் மட்டுமே இயங்கும். இணைய முன்னோட்டத்தில் போலி விளம்பரங்கள் அல்லது போலி பரிசுகள் வழங்கப்படாது.',
  adTrackCoinsTitle: '+10 ரூபி காயின்கள் பெறவும்',
  adTrackCoinsDesc: '1 முழு AdMob விளம்பரம் = 10 ரூபி காயின்கள்.',
  adTrackHintTitle: '1 இலவச பாதை குறிப்பு',
  adTrackHintDesc: '2 முழு AdMob விளம்பரங்கள் = 1 பாதை குறிப்பு.',
  adTrackKeyTitle: '1 விருப்ப நிலை சாவி',
  adTrackKeyDesc: '3 முழு AdMob விளம்பரங்கள் = 1 நிலை சாவி.',
  playBillingSectionTitle: 'Google Play Store தொகுப்புகள்',
  playBillingWebNotice:
    'Google Play Billing Android செயலியில் மட்டுமே உண்மையான கட்டணங்களைச் செயல்படுத்தும். அனைத்து வாங்குதல்களும் சர்வர் சரிபார்ப்பிற்கு உட்பட்டவை.',
  playBillingUnavailableBtn: 'Android Play Store மட்டும்',
  playBillingPending: 'Google Play உறுதிப்படுத்தலுக்காக காத்திருக்கிறது.',
  playBillingVerifying: 'Google Play வாங்குதல் சரிபார்க்கப்படுகிறது...',
  playBillingCancelled: 'வாங்குதல் ரத்து செய்யப்பட்டது. கட்டணம் வசூலிக்கப்படவில்லை.',
  restorePurchases: 'வாங்குதல்களை மீட்டெடு',
  restorePurchasesSuccess: 'நிரந்தர வாங்குதல்கள் சரிபார்க்கப்பட்டு மீட்டெடுக்கப்பட்டன.',
  restorePurchasesEmpty: 'மீட்டெடுக்க நிரந்தர Google Play வாங்குதல்கள் எதுவும் இல்லை.',
  ownedBadge: 'உரிமையானது',
  adFreeActiveBadge: 'விளம்பரமில்லா நிலை',
  boardThemesTitle: 'படிக பலகைத் தீம்கள்',
  themeActiveLabel: 'செயலில்',
  themeLockedLabel: 'தீம் தொகுப்பு',
  subscriptionComingSoonTitle: 'எதிர்கால சந்தாக்கள் (தற்போது செயலில் இல்லை)',
  language: 'மொழி',
  soundEffects: 'ஒலி விளைவுகள்',
  soundVolume: 'ஒலி அளவு',
  backgroundMusic: 'பின்னணி இசை',
  musicVolume: 'இசை அளவு',
  hapticFeedback: 'அதிர்வு',
  notifications: 'அறிவிப்புகள்',
  notificationsMaster: 'அனைத்து அறிவிப்புகள்',
  notificationInbox: 'அறிவிப்புகள்',
  unreadCountLabel: 'படிக்காதவை',
  markAllRead: 'அனைத்தையும் படித்ததாகக் குறி',
  clearHistory: 'வரலாற்றை அழி',
  clearHistoryConfirmTitle: 'அறிவிப்பு வரலாற்றை அழிக்கவா?',
  clearHistoryConfirmBody:
    'பழைய அறிவிப்புகள் இன்பாக்ஸிலிருந்து நீக்கப்படும். அமைப்புகளில் எப்போது வேண்டுமானாலும் வகைகளை மாற்றலாம்.',
  noNotifications: 'புதிய அறிவிப்புகள் எதுவும் இல்லை.',
  openAction: 'திற',
  permissionBenefitTitle: 'RUBI MINE புதுப்பிப்புகளைப் பெறுங்கள்',
  permissionBenefitBody:
    'புதிய நிலைகள், போனஸ் காயின் சலுகைகள் மற்றும் RUBI TECH PARK புதிய கேம் வெளியீடுகளை உடனே அறியலாம்.',
  enableNotificationsBtn: 'அறிவிப்புகளை அனுமதி',
  notNowBtn: 'இப்போது வேண்டாம்',
  permissionBlockedNotice:
    'சாதன அமைப்புகளில் அறிவிப்புகள் தடுக்கப்பட்டுள்ளன. அறிவிப்புகளைப் பெற அவற்றை இயக்கவும்.',
  categoryLabels: {
    game_updates: 'விளையாட்டு புதுப்பிப்புகள்',
    new_games: 'RUBI TECH PARK புதிய கேம்கள்',
    new_apps: 'புதிய மொபைல் செயலிகள்',
    new_websites: 'புதிய இணையதள வெளியீடுகள்',
    offers: 'சிறப்பு சலுகைகள் & விளம்பரங்கள்',
    announcements: 'முக்கிய அறிவிப்புகள்',
  },
  on: 'இயக்கம்',
  off: 'நிறுத்தம்',
  level: 'நிலை',
  chapter: 'அத்தியாயம்',
  pairs: 'இணைகள்',
  moves: 'நகர்வுகள்',
  boardFill: 'பலகை',
  time: 'நேரம்',
  stars: 'நட்சத்திரம்',
  locked: 'பூட்டப்பட்டது',
  completed: 'முடிந்தது',
  claim: 'பெறுக',
  claimed: 'பெறப்பட்டது',
  claimChest: 'புதையல் பெட்டியைத் திற',
  dayStreak: 'தொடர் நாட்கள்',
  day: 'நாள்',
  congratsHeadline: 'நிலை முடிந்தது!',
  congratsSubline: 'ரூபி படிக வெற்றி!',
  coinsCollectedLabel: 'சேகரித்த காயின்கள்',
  bestMovesLabel: 'சிறந்த நகர்வுகள்',
  starsEarnedLabel: 'பெற்ற நட்சத்திரங்கள்',
  levelFailed: 'முயற்சி தோல்வி',
  outOfMoves: 'நகர்வுகள் முடிந்தன',
  timeExpired: 'நேரம் முடிந்தது',
  tryAgain: 'மீண்டும் முயற்சி செய்',
  extraMoves: '+5 நகர்வுகள்',
  freeHintAd: 'குறிப்பு (2 விளம்பரம்)',
  basicHint: 'பாதை குறிப்பு',
  revealPair: 'இணை காட்டு',
  removeWrong: 'தவறு நீக்கு',
  insufficientCoins: 'போதுமான ரூபி காயின்கள் இல்லை. நிலைகளை முடித்து அல்லது தினசரி பரிசு பெற்று காயின்கள் சேர்க்கவும்.',
  adRewardSuccess: 'சரிபார்க்கப்பட்ட பரிசு உங்கள் கணக்கில் சேர்க்கப்பட்டது.',
  adCancelled: 'விளம்பரம் பாதியில் மூடப்பட்டது. பரிசு வழங்கப்படவில்லை.',
  adFailedOffline: 'இணைய இணைப்பு இல்லை. தயவுசெய்து மீண்டும் முயற்சிக்கவும்.',
  adSponsorTitle: 'Google AdMob பரிசு விளம்பரம்',
  adClaimReward: 'பரிசு பெறுக',
  adCloseEarly: 'மூடு',
  tripleCoinsTitle: 'உங்கள் காயின்களை 3 மடங்காக்குங்கள்!',
  tripleCoinsSubtitle: 'விளம்பரம் பார்த்து 3X காயின்கள் பெறுங்கள்!',
  tripleCoinsNormalLabel: 'சாதாரணம்',
  tripleCoinsBonusLabel: 'போனஸ்',
  tripleCoinsTotalLabel: '3X மொத்தம்',
  watchAdTripleCoins: 'விளம்பரம் பார் – 3X காயின்கள்',
  tripleCoinsClaimed: '3X பரிசு பெறப்பட்டது!',
  tripleCoinsAlreadyClaimed: 'இந்த நிலைக்கான 3X பரிசு ஏற்கனவே பெறப்பட்டது.',
  tripleCoinsSuccessTitle: '3X காயின்கள் திறக்கப்பட்டது!',
  unlockSpendTitle: 'விளம்பரம் பார்த்துத் திறக்கவும்',
  unlockSpendSubtitle: 'இந்த ஒரு செயல்பாட்டைத் திறக்க ஒரு சிறிய விளம்பரம் பார்க்கவும்.',
  unlockSpendCostLabel: 'தேவையான காயின்கள்',
  unlockSpendBalanceLabel: 'உங்கள் இருப்பு',
  unlockSpendFreeNote: '0 காயின்கள் (இலவசம்)',
  watchAdUnlockBtn: 'விளம்பரம் பார் & திற',
  unlockSpendOneTimeNote: 'ஒரு முழு விளம்பரம் இந்த ஒரு செயல்பாட்டை மட்டுமே திறக்கும். விளம்பரம் முடிந்த பிறகே காயின்கள் கழிக்கப்படும்.',
  unlockSpendInsufficient: 'போதுமான ரூபி காயின்கள் இல்லை. முதலில் காயின்கள் சேர்க்கவும்.',
  unlockSpendSuccess: 'திறக்கப்பட்டது! செயல்பாடு முடிந்தது.',
  reviewUtilityLabel: 'ஆய்வு & தவறு நீக்கு',
  resetUtilityLabel: 'பலகையை அழி',
  nothingToReset: 'பலகை ஏற்கனவே காலியாக உள்ளது.',
  nothingToReview: 'ஆய்வு செய்ய முதலில் ஒரு பாதையை வரையவும்.',
  interstitialTitle: 'படிக இடைவேளை',
  interstitialContinue: 'தொடரவும்',
  playerNickname: 'வீரர் பெயர்',
  saveChanges: 'சேமி',
  back: 'பின்',
  close: 'மூடு',
  ok: 'சரி',
  cancel: 'ரத்து',
  confirm: 'உறுதிப்படுத்து',
  sequenceHint: 'எண் வரிசைப்படி (1 → 2) படிகங்களை இணைக்கவும்',
  invalidMoveObstacle: 'கல் தடையால் வழி மூடப்பட்டுள்ளது',
  invalidMoveLocked: 'பூட்டிய கட்டம் — முதலில் 1-வது இணையை முடி',
  invalidMoveOneWay: 'ஒருவழிப் பாதை — அம்புக்குறி திசையில் செல்லவும்',
  invalidMoveCross: 'பாதைகள் ஒன்றையொன்று கடக்கக் கூடாது',
  invalidMoveGate: 'மாறும் கதவு மூடியுள்ளது — வேறு இணையை இணைக்கவும்',
  invalidMoveSpiralFrozen: 'பனியில் உறைந்த கல்! முதலில் சுற்றியுள்ள சுழல் பாதை (1 → 2 → 3) வழியே இணைக்கவும்.',
  invalidMoveChainLocked: 'சங்கிலியால் பூட்டிய கல்! முதலில் சங்கிலி வெட்டி வழியே பாதையை அமைக்கவும்.',
  invalidMoveLava: 'எரிமலைக் குழம்பு தடுக்கிறது — முதலில் 1-வது இணையை முடித்து குளிரவைக்கவும்.',
  invalidMoveMagicKey: 'கதவு பூட்டப்பட்டுள்ளது — முதலில் மாயச் சாவியை எடுக்கவும்.',
  invalidMoveCrystalCage: 'படிகக் கூண்டு பூட்டப்பட்டுள்ளது — தேவையான இணைகளை முதலில் முடிக்கவும்.',
  spiralIceBroken: 'சுழல் ஆற்றல்! பனிக்கட்டி உடைந்து கல் திறந்தது!',
  chainCutSuccess: 'சங்கிலி வெட்டப்பட்டது! பூட்டிய கல் திறந்தது!',
  lavaCooled: 'எரிமலைக் குழம்பு குளிர்ந்து வழி திறந்தது!',
  magicKeyCollected: 'மாயச் சாவி கிடைத்தது! கதவு திறந்தது!',
  crystalCageBroken: 'படிகக் கூண்டு உடைந்தது!',
  treasureChestOpened: 'புதையல் பெட்டி திறந்தது! +10 போனஸ் காயின்கள்!',
  spiralMechanicHint: 'பனியில் உறைந்த கல்லை உடைக்க சுற்றியுள்ள சுழல் எண்கள் (1 → 2 → 3) வழியே பாதையை இழுக்கவும்.',
  chainMechanicHint: 'பூட்டிய கல்லின் சங்கிலியை வெட்ட சங்கிலி வெட்டி வழியே பாதையை இணைக்கவும்.',
  chapterCompleteTitle: 'அத்தியாயம் முடிந்தது!',
  nextWorldUnlocked: 'அடுத்த உலகம் திறக்கப்பட்டது',
  signatureGemsLabel: 'சிறப்பு படிகங்கள்',
  enterNextChapter: 'அடுத்த அத்தியாயத்திற்குச் செல்',
  fullBoardRequired: 'இந்த நிலையை முடிக்க அனைத்து காலி இடங்களையும் நிரப்பவும்.',
  bonusCrystalFound: 'மறைந்த போனஸ் படிகம் கிடைத்தது (+5 காயின்கள்)',
  validationTitles: {
    selectLevel: 'நிலையைத் தேர்ந்தெடுக்கவும்',
    fillColumns: 'காலி நெடுவரிசைகளை நிரப்பவும்',
    completeSpaces: 'அனைத்து காலி இடங்களையும் நிரப்பவும்',
    invalidMove: 'தவறான நகர்வு',
    noMoves: 'நகர்வுகள் இல்லை',
    selectCrystals: 'பொருத்தமான படிகங்களைத் தேர்ந்தெடுக்கவும்',
    networkError: 'இணையப் பிழை',
    loginRequired: 'உள்நுழைவு தேவை',
    rewardGranted: 'பரிசு திறக்கப்பட்டது',
    warning: 'கவனத்திற்கு',
  },
  validationMessages: {
    selectLevel: 'விளையாடத் திறக்கப்பட்ட நிலையைத் தேர்ந்தெடுக்கவும்.',
    fillColumns: 'இந்தப் புதிரை முடிக்க காலி நெடுவரிசைகளை நிரப்பவும்.',
    completeSpaces: 'வெற்றி பெற பலகையில் உள்ள அனைத்து காலி இடங்களையும் நிரப்பவும்.',
    invalidMove: 'தவறான நகர்வு — பாதைகள் தடைகள் அல்லது பிற பாதைகளைக் கடக்கக் கூடாது.',
    noMoves: 'தற்போதைய பாதையில் நகர்வுகள் இல்லை. பின்செல் அல்லது பலகையை மீட்டமைக்கவும்.',
    selectCrystals: 'சரியான இணைப்பை உருவாக்க ஒரே நிறப் படிகங்களைத் தேர்ந்தெடுக்கவும்.',
    networkError: 'இணைய இணைப்பு துண்டிக்கப்பட்டுள்ளது. இணைப்பைச் சரிபார்த்து மீண்டும் முயற்சிக்கவும்.',
    loginRequired: 'உங்கள் RUBI MINE முன்னேற்றத்தைச் சேமிக்க Google உள்நுழைவு தேவை.',
  },
  allChapters: '100 அத்தியாயங்கள் · 1,000 நிலைகள்',
  completedLevels: 'முடித்த நிலைகள்',
  totalStars: 'மொத்த நட்சத்திரங்கள்',
  feedbackTitle: 'உங்கள் கருத்து',
  feedbackQuestion: 'நம்ம RUBI MINE விளையாட்டு உங்களுக்கு பிடித்திருக்கிறதா?',
  rateUs: 'மதிப்பிடுங்கள் ⭐',
  sendFeedback: 'கருத்து அனுப்பு',
  maybeLater: 'பின்னர் பார்க்கலாம்',
  feedbackPlaceholder: 'விளையாட்டைப் பற்றிய உங்கள் கருத்தை எழுதவும்...',
  submitFeedback: 'சமர்ப்பி',
  feedbackThanks: 'உங்கள் கருத்துக்கு நன்றி!',
  difficultyLabels: {
    Beginner: 'தொடக்கம்',
    Easy: 'எளிது',
    Medium: 'நடுத்தரம்',
    Hard: 'கடினம்',
    Expert: 'நிபுணர்',
    Master: 'மாஸ்டர்',
  },
  mechanicLabels: {
    basic: 'படிக இணைப்பு',
    full_board: 'முழுப் பலகை',
    obstacles: 'கல் தடைகள்',
    locked_tiles: 'பூட்டிய கதவுகள்',
    portals: 'மாய வாயில்கள்',
    sequence: 'வரிசை இணைப்பு',
    one_way: 'ஒருவழிப் பாதை',
    move_limit: 'நகர்வு வரம்பு',
    shifting_gates: 'மாறும் கதவுகள்',
    bonus_crystal: 'போனஸ் படிகம்',
    prism_switch: 'பிரிசம் சுவிட்ச்',
    timed: 'நேரச் சவால்',
    spiral_frozen: 'சுழல் பனிப் படிகம்',
    chain_lock: 'சங்கிலிப் பூட்டு',
    lava_block: 'எரிமலைக் கல்',
    magic_key: 'மாயச் சாவி & கதவு',
    crystal_cage: 'படிகக் கூண்டு',
    treasure_chest: 'புதையல் பெட்டி',
  },
  tutorialHint: 'ஒரே நிறப் படிகங்களைப் பாதைகள் கடக்காமல் இழுத்து இணைக்கவும்.',
};

export function getTranslations(lang: Language): Translations {
  return lang === 'ta' ? TA : EN;
}
