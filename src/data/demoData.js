import heroCourtyardImg from '../assets/images/hero_bengaluru_stay_1796188254331.jpg'

export const HERO_MEDIA = heroCourtyardImg

export const ADMIN_EMAIL = 'ashabhagoji3399@gmail.com'

export const BENGALURU_CENTER = { lat: 12.9716, lng: 77.5946 }

export const BENGALURU_LOCALITIES = [
  'Indiranagar',
  'Koramangala',
  'HSR Layout',
  'Whitefield',
  'Jayanagar',
  'BTM Layout',
  'Electronic City',
  'Marathahalli',
  'Hebbal',
  'Bellandur',
  'JP Nagar',
  'Malleshwaram',
  'Rajajinagar',
  'Yelahanka',
  'Banashankari',
]

export const POPULAR_LOCALITIES = [
  {
    name: 'Indiranagar',
    tagline: '100 Feet Road, HAL 2nd Stage & Purple Line Metro access',
  },
  {
    name: 'Koramangala',
    tagline: '1st to 8th Block startup corridors & campus hubs',
  },
  {
    name: 'HSR Layout',
    tagline: 'Sectors 1 to 7 near Outer Ring Road & Agara',
  },
  {
    name: 'Whitefield',
    tagline: 'ITPL, EPIP Zone & Kadugodi Metro corridor',
  },
]

export const NEARBY_LOCALITIES = {
  Indiranagar: ['Koramangala', 'Marathahalli', 'HSR Layout'],
  Koramangala: ['HSR Layout', 'BTM Layout', 'Indiranagar'],
  'HSR Layout': ['Koramangala', 'Bellandur', 'BTM Layout'],
  Whitefield: ['Marathahalli', 'Bellandur', 'Indiranagar'],
  Jayanagar: ['JP Nagar', 'BTM Layout', 'Banashankari'],
  'BTM Layout': ['HSR Layout', 'Koramangala', 'JP Nagar', 'Jayanagar'],
  'Electronic City': ['BTM Layout', 'HSR Layout', 'JP Nagar'],
  Marathahalli: ['Whitefield', 'Bellandur', 'Indiranagar'],
  Hebbal: ['Yelahanka', 'Malleshwaram', 'Rajajinagar'],
  Bellandur: ['HSR Layout', 'Marathahalli', 'Koramangala'],
  'JP Nagar': ['Jayanagar', 'Banashankari', 'BTM Layout'],
  Malleshwaram: ['Rajajinagar', 'Hebbal'],
  Rajajinagar: ['Malleshwaram', 'Hebbal'],
  Yelahanka: ['Hebbal', 'Malleshwaram'],
  Banashankari: ['Jayanagar', 'JP Nagar'],
}

export const GENDER_OPTIONS = ['Boys', 'Girls', 'Co-living']

export const OCCUPANCY_OPTIONS = ['Single', 'Double', 'Triple', '4-Sharing']

export const AMENITY_DEFINITIONS = [
  { key: 'meals', label: 'Meals Included' },
  { key: 'wifi', label: 'High-Speed Wi-Fi' },
  { key: 'laundry', label: 'Laundry / Washing Machine' },
  { key: 'ac', label: 'Air Conditioning' },
  { key: 'attachedBathroom', label: 'Attached Bathrooms' },
  { key: 'powerBackup', label: 'Power Backup' },
  { key: 'housekeeping', label: 'Housekeeping' },
  { key: 'cctv', label: 'Security & CCTV' },
  { key: 'parking', label: 'Parking' },
]

export const PHOTO_CATEGORIES = [
  'Exterior',
  'Bedroom',
  'Bathroom',
  'Kitchen',
  'Dining',
  'Common Area',
]

export const REPORT_ISSUE_TYPES = [
  'Incorrect rent/deposit',
  'Wrong address/map pin',
  'Wrong phone number',
  'Suspected fake or scam listing',
  'PG permanently closed',
  'Other',
]

export const LOCALITY_GUIDES = [
  {
    name: 'Indiranagar',
    zone: 'East-Central Bengaluru',
    transit: 'Purple Line Metro (Indiranagar & Halasuru) · Old Airport Road',
    landmarks: '100 Feet Road, CMH Road, HAL 2nd Stage, Domlur',
    summary:
      'Walkable residential lanes beside commercial tech offices, Indiranagar Metro station, and Domlur inner ring corridors.',
  },
  {
    name: 'Koramangala',
    zone: 'South-East Bengaluru',
    transit: 'Inner Ring Road · Hosur Road · Ejipura & Silk Board access',
    landmarks: '1st to 8th Block, Sony World Signal, Forum / Nexus Mall, St. John’s',
    summary:
      'Dense startup, university, and co-living hub with tree-lined blocks and direct buses toward HSR Layout and Indiranagar.',
  },
  {
    name: 'HSR Layout',
    zone: 'South-East Bengaluru',
    transit: 'Outer Ring Road (ORR) · Agara Junction · Silk Board',
    landmarks: '27th Main Road, Sectors 1 to 7, BDA Complex, Agara Lake',
    summary:
      'Planned residential sectors favoured by Outer Ring Road and Koramangala professionals looking for quieter streets.',
  },
  {
    name: 'Whitefield',
    zone: 'East Bengaluru',
    transit: 'Purple Line Metro (ITPL, Kadugodi, Hoodi) · Brookefield',
    landmarks: 'ITPL Main Road, EPIP Zone, Hope Farm, Brookefield, Kundalahalli',
    summary:
      'Major IT corridor anchored by ITPL and EPIP campuses, served directly by the Purple Line Metro extension.',
  },
  {
    name: 'Marathahalli',
    zone: 'East Bengaluru',
    transit: 'Outer Ring Road · Old Airport Road · Kundalahalli Gate',
    landmarks: 'Marathahalli Bridge, AECS Layout, Tulsi Theater Road, EcoSpace access',
    summary:
      'Central ORR junction connecting Bellandur, Brookefield, and HAL corridors with frequent city bus connectivity.',
  },
  {
    name: 'Bellandur',
    zone: 'South-East ORR',
    transit: 'Outer Ring Road IT Corridor · Sarjapur Junction',
    landmarks: 'Ecospace, Embassy TechVillage, Bellandur Gate, Green Glen Layout',
    summary:
      'Walking-distance residential pockets alongside Bengaluru’s largest Outer Ring Road technology parks.',
  },
  {
    name: 'BTM Layout',
    zone: 'South Bengaluru',
    transit: 'Outer Ring Road · Bannerghatta Road · Jayadeva Interchange',
    landmarks: '1st & 2nd Stage, Udupi Garden, Madiwala Lake, Silk Board',
    summary:
      'Budget-friendly and mid-range student/tech PG belt bordered by Koramangala, HSR Layout, and Jayanagar.',
  },
  {
    name: 'Electronic City',
    zone: 'South Bengaluru',
    transit: 'Hosur Road Elevated Expressway · NICE Road',
    landmarks: 'Phase 1 & Phase 2, Neeladri Nagar, Bettadasanapura, Infosys Campus',
    summary:
      'Dedicated southern electronics and IT park belt with affordable shared accommodations near Phase 1 and Phase 2 gates.',
  },
  {
    name: 'Jayanagar',
    zone: 'South Bengaluru',
    transit: 'Green Line Metro (Jayanagar, South End Circle, RV Road)',
    landmarks: '4th Block Shopping Complex, 9th Block, East End Circle',
    summary:
      'Established tree-lined residential blocks with Green Line Metro access and ladies/student PGs near colleges.',
  },
  {
    name: 'JP Nagar',
    zone: 'South Bengaluru',
    transit: 'Green Line Metro (JP Nagar) · Outer Ring Road South',
    landmarks: '1st to 7th Phase, Ring Road, Bannerghatta Main Road access',
    summary:
      'Calm southern neighbourhood blending residential apartments, Bannerghatta offices, and Metro stations.',
  },
  {
    name: 'Banashankari',
    zone: 'South-West Bengaluru',
    transit: 'Green Line Metro (Banashankari) · Outer Ring Road',
    landmarks: '2nd & 3rd Stage, Kathriguppe, BDA Complex, PES University corridor',
    summary:
      'Student and commuter neighbourhood with straightforward Green Line Metro and ring-road transit.',
  },
  {
    name: 'Malleshwaram',
    zone: 'North-West Bengaluru',
    transit: 'Green Line Metro (Mantri Square Sampige Road, Mahalakshmi)',
    landmarks: '8th Cross, 18th Cross, IISc Campus border, Sankey Tank',
    summary:
      'Classic heritage Bengaluru neighbourhood close to IISc, academic institutes, and Green Line Metro stops.',
  },
  {
    name: 'Rajajinagar',
    zone: 'West Bengaluru',
    transit: 'Green Line Metro (Rajajinagar, Mahalakshmi) · Chord Road',
    landmarks: '1st to 6th Block, Orion Mall, World Trade Center Bengaluru',
    summary:
      'Well-planned western blocks bordering Malleshwaram with Metro connectivity to Peenya and Majestic.',
  },
  {
    name: 'Hebbal',
    zone: 'North Bengaluru',
    transit: 'Bellary Road (NH 44) · Outer Ring Road North · Airport corridor',
    landmarks: 'Manyata Tech Park, Hebbal Flyover, Kempapura, RT Nagar border',
    summary:
      'Key northern IT gateway serving Manyata Tech Park professionals and Airport Road commuters.',
  },
  {
    name: 'Yelahanka',
    zone: 'North Bengaluru',
    transit: 'Bellary Road (NH 44) · Yelahanka Railway & Airport Corridor',
    landmarks: 'Yelahanka New Town, Kogilu Cross, Bagalur Cross, University campuses',
    summary:
      'Spacious northern suburban zone close to engineering colleges, aerospace parks, and Kempegowda Airport.',
  },
]

export const ENQUIRY_STATUSES = ['New', 'Contacted', 'Visit Scheduled', 'Closed']

export const PUBLISHED_STATUSES = ['approved', 'public', 'pending']

export const LISTING_STATUS_LABELS = {
  approved: 'Verified by Stay Wise BLR',
  public: 'Public listing – details need confirmation',
  pending: 'Public listing – details need confirmation',
  rejected: 'Rejected (Hidden)',
  unpublished: 'Unpublished (Hidden)',
}
