/* JavaScript Logic for G&D Travels Booking Platform */

/* Client-Side MongoDB Simulator */
class MongoCollection {
  constructor(name) {
    this.name = name;
    this.dbName = 'gd_travels_mongodb';
    this.data = JSON.parse(localStorage.getItem(`${this.dbName}_${this.name}`)) || [];
    
    // Seed default users if they don't exist
    if (this.name === 'users') {
      const hasJane = this.data.some(u => u.email === 'jane@example.com');
      if (!hasJane) {
        this.data.push({
          _id: 'mongo_5f9a6b8e3a2b1c4d9e0f1234',
          name: "Jane Smith",
          email: "jane@example.com",
          mobile: "9876543210",
          address: "123 Luxury Way, Beverly Hills, CA",
          password: "password123",
          role: "user",
          dateCreated: new Date().toISOString()
        });
      }
      
      const hasAdmin = this.data.some(u => u.email === 'admin@gd.com');
      if (!hasAdmin) {
        this.data.push({
          _id: 'mongo_5f9a6b8e3a2b1c4d9e0f1235',
          name: "Admin Concierge",
          email: "admin@gd.com",
          mobile: "0000000000",
          address: "G&D Headquarters, New York",
          password: "admin123",
          role: "admin",
          dateCreated: new Date().toISOString()
        });
      }
      this.save();
    }
  }

  save() {
    localStorage.setItem(`${this.dbName}_${this.name}`, JSON.stringify(this.data));
  }

  // Find a single document matching the query
  async findOne(query) {
    console.log(`%c[MongoDB] db.${this.name}.findOne(${JSON.stringify(query)})`, 'color: #10b981; font-weight: bold;');
    
    return this.data.find(item => {
      // Loop through keys in query
      for (const key in query) {
        if (key === '$or') {
          // Check if any condition in the $or array matches
          const conditions = query['$or'];
          const matched = conditions.some(cond => {
            for (const subKey in cond) {
              if (item[subKey] !== cond[subKey]) return false;
            }
            return true;
          });
          if (!matched) return false;
        } else {
          if (item[key] !== query[key]) return false;
        }
      }
      return true;
    }) || null;
  }

  // Find multiple documents matching the query
  async find(query = {}) {
    console.log(`%c[MongoDB] db.${this.name}.find(${JSON.stringify(query)})`, 'color: #10b981; font-weight: bold;');
    
    return this.data.filter(item => {
      for (const key in query) {
        if (item[key] !== query[key]) return false;
      }
      return true;
    });
  }

  // Insert a single document
  async insertOne(doc) {
    console.log(`%c[MongoDB] db.${this.name}.insertOne(${JSON.stringify(doc)})`, 'color: #10b981; font-weight: bold;');
    
    const newDoc = {
      _id: 'mongo_' + Math.random().toString(36).substr(2, 9),
      ...doc,
      dateCreated: new Date().toISOString()
    };
    this.data.push(newDoc);
    this.save();
    return { acknowledged: true, insertedId: newDoc._id };
  }

  // Delete a single document matching the query
  async deleteOne(query) {
    console.log(`%c[MongoDB] db.${this.name}.deleteOne(${JSON.stringify(query)})`, 'color: #ef4444; font-weight: bold;');
    
    const index = this.data.findIndex(item => {
      for (const key in query) {
        if (item[key] !== query[key]) return false;
      }
      return true;
    });
    
    if (index !== -1) {
      this.data.splice(index, 1);
      this.save();
      return { acknowledged: true, deletedCount: 1 };
    }
    return { acknowledged: true, deletedCount: 0 };
  }
}

class MongoClient {
  constructor() {
    this.users = new MongoCollection('users');
    this.bookings_flights = new MongoCollection('bookings_flights');
    this.bookings_hotels = new MongoCollection('bookings_hotels');
    this.bookings_agencies = new MongoCollection('bookings_agencies');
    console.log('%c[MongoDB] Connected to database: gd_travels_mongodb', 'color: #059669; font-weight: bold; font-size: 1.1em;');
  }
}

class GDTravelsApp {
  constructor() {
    // Application State
    this.currentView = 'home';
    this.currentSearchTab = 'flights';
    this.theme = localStorage.getItem('gd_travels_theme') || 'dark';

    // User authentication database & active session
    this.db = new MongoClient();
    this.currentUser = JSON.parse(localStorage.getItem('gd_travels_current_user')) || null;
    this.pendingBookingAction = null; // Stores booking intent if guest gets prompted to sign in

    // Selected items for booking process (temp storage)
    this.selectedFlight = null;
    this.selectedHotel = null;
    this.selectedAgency = null;

    // Filter states
    this.filters = {
      destCategory: 'all',
      flights: {
        airline: 'all',
        maxPrice: 5000,
        nonstop: false,
        amenities: false,
        sort: 'price-asc'
      },
      hotels: {
        location: 'all',
        maxPrice: 3000,
        pool: false,
        spa: false,
        dining: false,
        sort: 'rating-desc'
      },
      agencies: {
        specialty: 'all',
        region: 'all'
      }
    };

    // Seed Data
    this.initMockDatabase();

    // Hero background slideshow state
    this.heroBackgrounds = [
      'assets/hero_bg.png',
      'assets/kyoto_temple.png',
      'assets/amalfi_coast.png',
      'assets/swiss_alps.png',
      'assets/santorini_hotel.png'
    ];
    this.currentHeroBgIndex = 0;
    this.heroIntervalId = null;

    // Flights header background slideshow state
    this.currentFlightsBgIndex = 0;
    this.flightsIntervalId = null;
  }

  initMockDatabase() {
    // Curated destinations on homepage
    this.destinations = [
      {
        id: 'dest-amalfi',
        title: 'Amalfi Coast Retreat',
        location: 'Salerno, Italy',
        tag: 'coastal',
        price: 850,
        img: 'assets/amalfi_coast.png',
        rating: 4.9
      },
      {
        id: 'dest-kyoto',
        title: 'Kyoto Sanctuary Garden',
        location: 'Kyoto, Japan',
        tag: 'cultural',
        price: 950,
        img: 'assets/kyoto_temple.png',
        rating: 5.0
      },
      {
        id: 'dest-swiss',
        title: 'Alpine Vista Chalet',
        location: 'Zermatt, Switzerland',
        tag: 'alpine',
        price: 1100,
        img: 'assets/swiss_alps.png',
        rating: 4.8
      }
    ];

    // Flights Database
    this.flights = [
      {
        id: 'f-1',
        airline: 'G&D Airways',
        number: 'GD-108',
        logo: 'G&D',
        fromCode: 'JFK',
        fromCity: 'New York',
        fromAirport: 'John F. Kennedy Intl Airport',
        toCode: 'KIX',
        toCity: 'Kyoto',
        toAirport: 'Kansai Intl Airport',
        depTime: '11:30 AM',
        arrTime: '02:50 PM',
        duration: '14h 20m',
        price: 1850,
        nonstop: true,
        amenities: true,
        aircraft: 'Airbus A350-1000',
        baggage: '3x 32kg (Luxury Allowance)',
        refundable: 'Fully Refundable',
        layover: 'Non-stop',
        mileage: '7,000 mi'
      },
      {
        id: 'f-2',
        airline: 'Horizon Luxe',
        number: 'HZ-450',
        logo: 'H',
        fromCode: 'JFK',
        fromCity: 'New York',
        fromAirport: 'John F. Kennedy Intl Airport',
        toCode: 'NAP',
        toCity: 'Amalfi Coast',
        toAirport: 'Naples Capodichino Airport',
        depTime: '08:15 PM',
        arrTime: '10:45 AM',
        duration: '8h 30m',
        price: 1450,
        nonstop: true,
        amenities: true,
        aircraft: 'Boeing 787-9 Dreamliner',
        baggage: '2x 32kg (First-Class Allowance)',
        refundable: 'Refundable (Fees Apply)',
        layover: 'Non-stop',
        mileage: '4,400 mi'
      },
      {
        id: 'f-3',
        airline: 'Apex Jet',
        number: 'AP-901',
        logo: 'A',
        fromCode: 'JFK',
        fromCity: 'New York',
        fromAirport: 'John F. Kennedy Intl Airport',
        toCode: 'ZRH',
        toCity: 'Swiss Alps',
        toAirport: 'Zurich Airport',
        depTime: '06:00 PM',
        arrTime: '07:45 AM',
        duration: '7h 45m',
        price: 920,
        nonstop: true,
        amenities: false,
        aircraft: 'Boeing 777-300ER',
        baggage: '1x 23kg Standard Baggage',
        refundable: 'Non-Refundable',
        layover: 'Non-stop',
        mileage: '3,900 mi'
      },
      {
        id: 'f-4',
        airline: 'Ethihad Airways',
        number: 'ET-881',
        logo: 'ET',
        fromCode: 'JFK',
        fromCity: 'New York',
        fromAirport: 'John F. Kennedy Intl Airport',
        toCode: 'KIX',
        toCity: 'Kyoto',
        toAirport: 'Kansai Intl Airport',
        depTime: '01:10 PM',
        arrTime: '06:30 PM',
        duration: '16h 20m',
        price: 1200,
        nonstop: false,
        amenities: true,
        aircraft: 'Airbus A330-900neo',
        baggage: '2x 32kg Baggage Included',
        refundable: 'Fully Refundable',
        layover: '1 Stop: Munich (MUC) - 1h 40m',
        mileage: '7,000 mi'
      },
      {
        id: 'f-5',
        airline: 'G&D Airways',
        number: 'GD-303',
        logo: 'G&D',
        fromCode: 'JFK',
        fromCity: 'New York',
        fromAirport: 'John F. Kennedy Intl Airport',
        toCode: 'NAP',
        toCity: 'Amalfi Coast',
        toAirport: 'Naples Capodichino Airport',
        depTime: '09:00 AM',
        arrTime: '03:15 PM',
        duration: '11h 15m',
        price: 750,
        nonstop: false,
        amenities: false,
        aircraft: 'Boeing 787-8 Dreamliner',
        baggage: '1x 23kg Baggage Included',
        refundable: 'Refundable (Fees Apply)',
        layover: '1 Stop: Rome (FCO) - 2h 15m',
        mileage: '4,400 mi'
      },
      {
        id: 'f-6',
        airline: 'G&D Airways',
        number: 'GD-210',
        logo: 'G&D',
        fromCode: 'LHR',
        fromCity: 'London',
        fromAirport: 'London Heathrow Airport',
        toCode: 'IST',
        toCity: 'Istanbul',
        toAirport: 'Istanbul Airport',
        depTime: '08:30 AM',
        arrTime: '02:15 PM',
        duration: '3h 45m',
        price: 650,
        nonstop: true,
        amenities: true,
        aircraft: 'Airbus A321neo',
        baggage: '2x 32kg Included',
        refundable: 'Refundable (Fees Apply)',
        layover: 'Non-stop',
        mileage: '1,545 mi'
      },
      {
        id: 'f-7',
        airline: 'G&D Airways',
        number: 'GD-704',
        logo: 'G&D',
        fromCode: 'LHR',
        fromCity: 'London',
        fromAirport: 'London Heathrow Airport',
        toCode: 'DOH',
        toCity: 'Doha',
        toAirport: 'Hamad Intl Airport',
        depTime: '03:00 PM',
        arrTime: '09:45 PM',
        duration: '6h 45m',
        price: 1100,
        nonstop: true,
        amenities: true,
        aircraft: 'Airbus A350-1000',
        baggage: '3x 32kg Included',
        refundable: 'Fully Refundable',
        layover: 'Non-stop',
        mileage: '3,255 mi'
      },
      {
        id: 'f-8',
        airline: 'G&D Airways',
        number: 'GD-850',
        logo: 'G&D',
        fromCode: 'DOH',
        fromCity: 'Doha',
        fromAirport: 'Hamad Intl Airport',
        toCode: 'SIN',
        toCity: 'Singapore',
        toAirport: 'Changi Airport',
        depTime: '08:00 PM',
        arrTime: '08:40 AM',
        duration: '7h 40m',
        price: 1450,
        nonstop: true,
        amenities: true,
        aircraft: 'Airbus A380-800',
        baggage: '3x 32kg Included',
        refundable: 'Fully Refundable',
        layover: 'Non-stop',
        mileage: '3,877 mi'
      }
    ];

    // Hotels Database
    this.hotels = [
      {
        id: 'h-aman',
        name: 'Aman Sanctuary Kyoto',
        location: 'Kyoto, Japan',
        stars: 5,
        basePrice: 950,
        img: 'assets/kyoto_temple.png',
        pool: true,
        spa: true,
        dining: true,
        amenities: ['Private Infinity Pool', 'Michelin Star Dining', 'Traditional Onsen Spa', 'Zen Garden Views'],
        rating: 5.0,
        description: 'Tucked away in a secret valley, Aman Kyoto is an exquisite woodland sanctuary surrounded by moss-covered stone pathways and pristine zen gardens.',
        roomsLeft: 2,
        breakfast: 'Aman Japanese Set Breakfast',
        checkIn: '03:00 PM',
        checkOut: '12:00 PM',
        rooms: [
          { name: 'Deluxe Garden Suite', multiplier: 1.0, description: 'Elegant double room with breathtaking moss garden views and classic tatami mats.', occupancy: '2 Adults' },
          { name: 'Hillside Pavilion Villa', multiplier: 1.5, description: 'Spacious pavilion featuring a private outdoor hot spring bath (onsen).', occupancy: '2 Adults' },
          { name: 'Signature Onsen Residence', multiplier: 2.2, description: 'Ultra-exclusive multi-room residence with dedicated butler service.', occupancy: '4 Guests' }
        ]
      },
      {
        id: 'h-le-sirenuse',
        name: 'Le Sirenuse Positano',
        location: 'Amalfi Coast, Italy',
        stars: 5,
        basePrice: 850,
        img: 'assets/amalfi_coast.png',
        pool: true,
        spa: true,
        dining: true,
        amenities: ['Clifftop Pool', 'Oyster Bar & Fine Dining', 'Wellness Center', 'Balcony Sea Views'],
        rating: 4.9,
        description: 'An iconic clifftop luxury hotel in Positano, offering spectacular views of the Amalfi Coast and classic Italian summer elegance.',
        roomsLeft: 4,
        breakfast: 'Champagne Buffet Breakfast',
        checkIn: '02:00 PM',
        checkOut: '11:00 AM',
        rooms: [
          { name: 'Sea View Balcony Room', multiplier: 1.0, description: 'Charming private room with ceramic tile floors and panoramic sea views.', occupancy: '2 Adults' },
          { name: 'Clifftop Junior Suite', multiplier: 1.6, description: 'Deluxe suite with a separate seating area and a wide balcony overlooking the bay.', occupancy: '2 Adults' },
          { name: 'Royal Terrace Suite', multiplier: 2.5, description: 'Stunning top-floor luxury penthouse with a private heated jacuzzi and lounge deck.', occupancy: '4 Guests' }
        ]
      },
      {
        id: 'h-cervo',
        name: 'Cervo Mountain Resort',
        location: 'Swiss Alps, Zermatt',
        stars: 4,
        basePrice: 650,
        img: 'assets/swiss_alps.png',
        pool: false,
        spa: true,
        dining: true,
        amenities: ['Sauna & Wellness Ashram', 'Bontadini Dining Lounge', 'Ski-in / Ski-out Access', 'Matterhorn View'],
        rating: 4.8,
        description: 'A boutique mountain chalet resort featuring modern alpine styling, thermal spas, and breathtaking direct views of the iconic Matterhorn peak.',
        roomsLeft: 3,
        breakfast: 'Alps Organic Breakfast Buffet',
        checkIn: '03:00 PM',
        checkOut: '11:00 AM',
        rooms: [
          { name: 'Cosy Alpine Room', multiplier: 1.0, description: 'Warm wooden interior room with contemporary fireplace and local stone bathroom.', occupancy: '2 Adults' },
          { name: 'Matterhorn View Suite', multiplier: 1.5, description: 'Exclusive modern suite with a direct, unobstructed view of the Matterhorn.', occupancy: '2 Adults' },
          { name: 'Deluxe Spa Chalet Suite', multiplier: 2.2, description: 'Generous room with a private sauna, outdoor hot tub, and ski-in access.', occupancy: '4 Guests' }
        ]
      },
      {
        id: 'h-ritz-paris',
        name: 'The Ritz Palace Paris',
        location: 'Paris, France',
        stars: 5,
        basePrice: 1200,
        img: 'assets/paris_hotel.png',
        pool: true,
        spa: true,
        dining: true,
        amenities: ['Historical Ritz Club Spa', 'L\'Espadon Michelin Dining', 'Private Garden Suites', '24/7 Butler Service'],
        rating: 5.0,
        description: 'Located on the Place Vendôme, the Ritz Paris is a legendary palace representing the pinnacle of French history, elegance, and art de vivre.',
        roomsLeft: 3,
        breakfast: 'Complimentary Fine Pastries & Champagne Breakfast',
        checkIn: '03:00 PM',
        checkOut: '12:00 PM',
        rooms: [
          { name: 'Superior Queen Room', multiplier: 1.0, description: 'Louis XIV style room detailed with fine silks, antique desks, and marble baths.', occupancy: '2 Adults' },
          { name: 'Place Vendôme Suite', multiplier: 1.6, description: 'Elegant suite with high-ceilings overlooking the legendary Place Vendôme square.', occupancy: '2 Adults' },
          { name: 'Historical Imperial Suite', multiplier: 2.5, description: 'A national monument suite designed for royalty, including a private salon.', occupancy: '4 Guests' }
        ]
      },
      {
        id: 'h-mbs-singapore',
        name: 'Marina Bay Sands Hotel',
        location: 'Singapore',
        stars: 5,
        basePrice: 1100,
        img: 'assets/singapore_hotel.png',
        pool: true,
        spa: true,
        dining: true,
        amenities: ['World\'s Largest Rooftop Infinity Pool', 'Sands SkyPark Observatory', 'Banyan Tree Spa', 'Celebrity Chef Dining'],
        rating: 4.9,
        description: 'An architectural marvel offering luxury high-rise stays, exclusive shopping, and the world\'s most famous sky-high infinity pool.',
        roomsLeft: 5,
        breakfast: 'Complimentary International Gourmet Buffet',
        checkIn: '02:00 PM',
        checkOut: '11:00 AM',
        rooms: [
          { name: 'Deluxe King Room', multiplier: 1.0, description: 'Contemporary high-rise room with floor-to-ceiling city skyline views.', occupancy: '2 Adults' },
          { name: 'Orchid Club Room', multiplier: 1.4, description: 'Premium suite with access to the exclusive Club 55 lounge on the 55th floor.', occupancy: '2 Adults' },
          { name: 'Chairman Grand Suite', multiplier: 2.5, description: 'Massive luxury suite on top floors featuring media room, bar, and gym.', occupancy: '6 Guests' }
        ]
      },
      {
        id: 'h-burj-dubai',
        name: 'Burj Al Arab Jumeirah',
        location: 'Dubai, UAE',
        stars: 5,
        basePrice: 1600,
        img: 'assets/dubai_hotel.png',
        pool: true,
        spa: true,
        dining: true,
        amenities: ['Talise Spa Overlooking the Gulf', 'Al Mahara Underwater Dining', 'Private Beach Club Access', 'Gold-Plated Suites'],
        rating: 5.0,
        description: 'Rising from a man-made island, this iconic sail-shaped tower is the global benchmark for ultimate luxury services and private butler hospitality.',
        roomsLeft: 2,
        breakfast: 'Royal In-Suite Caviar & Champagne Breakfast',
        checkIn: '03:00 PM',
        checkOut: '12:00 PM',
        rooms: [
          { name: 'Deluxe Marina Suite', multiplier: 1.0, description: 'Two-floor luxury suite with floor-to-ceiling views of the Arabian Gulf.', occupancy: '2 Adults' },
          { name: 'Panoramic Gulf Suite', multiplier: 1.5, description: 'Ultra-exclusive corner suite with a massive 180-degree ocean views.', occupancy: '3 Adults' },
          { name: 'Royal Presidential Suite', multiplier: 2.5, description: 'Stately suite with private library, cinema room, and gold-plated bath.', occupancy: '5 Guests' }
        ]
      },
      {
        id: 'h-the-plaza',
        name: 'The Plaza Hotel',
        location: 'New York, USA',
        stars: 5,
        basePrice: 900,
        img: 'assets/new_york_hotel.png',
        pool: false,
        spa: true,
        dining: true,
        amenities: ['The Plaza Food Hall', 'Guerlain Spa Services', 'Art Deco Rooms', 'Fifth Avenue Valet'],
        rating: 4.9,
        description: 'An iconic luxury hotel at Central Park South, blending historic Gilded Age charm with modern elegance and Fifth Avenue luxury shopping.',
        roomsLeft: 4,
        breakfast: 'Grand Plaza Buffet Breakfast',
        checkIn: '03:00 PM',
        checkOut: '12:00 PM',
        rooms: [
          { name: 'Plaza Queen Room', multiplier: 1.0, description: 'Gilded Age inspired room featuring customized 24-karat gold-plated fixtures.', occupancy: '2 Adults' },
          { name: 'Central Park View Suite', multiplier: 1.5, description: 'Spacious parlor suite overlooking Central Park, with crystal chandeliers.', occupancy: '2 Adults' },
          { name: 'Royal Plaza Suite', multiplier: 2.4, description: 'Historic master suite styled after a grand European residence with chef kitchen.', occupancy: '4 Guests' }
        ]
      },
      {
        id: 'h-amangiri',
        name: 'Amangiri Canyon Resort',
        location: 'Utah Desert, USA',
        stars: 5,
        basePrice: 1800,
        img: 'assets/utah_hotel.png',
        pool: true,
        spa: true,
        dining: true,
        amenities: ['Desert Pavilion Pool', 'Navajo Healing Spa', 'Outdoor Fire Pit Lounges', 'Canyon Excursions'],
        rating: 5.0,
        description: 'A modernist desert sanctuary blending seamlessly into the dramatic red rock canyon landscape of southern Utah, offering ultimate remote seclusion.',
        roomsLeft: 2,
        breakfast: 'Champagne Canyon Breakfast',
        checkIn: '04:00 PM',
        checkOut: '12:00 PM',
        rooms: [
          { name: 'Desert View Suite', multiplier: 1.0, description: 'Minimalist suite with desert views, deep soaking tub, and open-air lounge.', occupancy: '2 Adults' },
          { name: 'Mesa Pool Suite', multiplier: 1.6, description: 'Luxury suite featuring a private pool and outdoor fireplace sky terrace.', occupancy: '2 Adults' },
          { name: 'Girijaala Presidential Suite', multiplier: 2.6, description: 'Huge desert compound with private pool, absolute canyon privacy, and chef kitchen.', occupancy: '4 Guests' }
        ]
      },
      {
        id: 'h-claridges',
        name: 'Claridge\'s Mayfair',
        location: 'London, UK',
        stars: 5,
        basePrice: 1000,
        img: 'assets/london_hotel.png',
        pool: false,
        spa: true,
        dining: true,
        amenities: ['The Foyer Afternoon Tea', 'Claridge\'s Luxury Spa', 'Art Deco Lounge', 'Mayfair Butler Service'],
        rating: 4.9,
        description: 'Mayfair\'s art deco jewel, Claridge\'s is the epitome of timeless English style, royal heritage, and impeccable luxury service.',
        roomsLeft: 3,
        breakfast: 'Full English Traditional Breakfast',
        checkIn: '03:00 PM',
        checkOut: '12:00 PM',
        rooms: [
          { name: 'Superior Mayfair Room', multiplier: 1.0, description: 'Impeccably designed art deco style room with hand-crafted furnishings.', occupancy: '2 Adults' },
          { name: 'Art Deco Studio Suite', multiplier: 1.5, description: 'Opulent suite with dynamic period styling and a marble fireplace lounge.', occupancy: '2 Adults' },
          { name: 'Royal Penthouse Suite', multiplier: 2.6, description: 'Magnificent rooftop suite with sweeping London views and private lift.', occupancy: '4 Guests' }
        ]
      },
      {
        id: 'h-one-only',
        name: 'One&Only Reethi Rah',
        location: 'Maldives',
        stars: 5,
        basePrice: 1500,
        img: 'assets/maldives_hotel.png',
        pool: true,
        spa: true,
        dining: true,
        amenities: ['Overwater Infinity Pool', 'One&Only Spa by ESPA', 'Private Lagoon Villas', 'Ocean PADI Centre'],
        rating: 5.0,
        description: 'An ultra-luxury all-villa island resort set on a private lagoon, surrounded by the warm, crystal blue waters of the Indian Ocean.',
        roomsLeft: 3,
        breakfast: 'Beachfront Champagne Breakfast',
        checkIn: '02:00 PM',
        checkOut: '12:00 PM',
        rooms: [
          { name: 'Beachfront Villa', multiplier: 1.0, description: 'Lush tropical beach garden villa with direct sandy path to the blue lagoon.', occupancy: '2 Adults' },
          { name: 'Overwater Pool Villa', multiplier: 1.6, description: 'Stunning villa suspended over the crystal water with an infinity pool.', occupancy: '2 Adults' },
          { name: 'Grand Sunset Residence', multiplier: 2.6, description: 'Maldives absolute pinnacle estate with private beach, canopy pool, and private chef.', occupancy: '6 Guests' }
        ]
      },
      {
        id: 'h-soneva',
        name: 'Soneva Kiri Resort',
        location: 'Koh Kood, Thailand',
        stars: 5,
        basePrice: 1300,
        img: 'assets/thailand_hotel.png',
        pool: true,
        spa: true,
        dining: true,
        amenities: ['Private Pool Villas', 'Treepod Canopy Dining', 'Eco-Den Spa Ashram', 'Cinema Paradiso Lagoon'],
        rating: 4.8,
        description: 'An eco-luxury retreat nestled in the tropical rainforest of an unspoiled Thai island, offering ultimate rustic luxury and oceanfront privacy.',
        roomsLeft: 2,
        breakfast: 'Complimentary Organic Forest Breakfast',
        checkIn: '03:00 PM',
        checkOut: '12:00 PM',
        rooms: [
          { name: 'Bayview Pool Villa Suite', multiplier: 1.0, description: 'Eco-chic pool villa tucked into high rainforest canopies with sea breezes.', occupancy: '2 Adults' },
          { name: 'Sunset Oceanview Pool Villa', multiplier: 1.5, description: 'Clifftop sanctuary villa overlooking the gulf with dramatic sunsets.', occupancy: '2 Adults' },
          { name: '4-Bedroom Beach Reserve', multiplier: 2.8, description: 'Gigantic family treehouse villa with water slide, private pool, and butler.', occupancy: '8 Guests' }
        ]
      },
      {
        id: 'h-grace-santorini',
        name: 'Grace Hotel Santorini',
        location: 'Santorini, Greece',
        stars: 5,
        basePrice: 1400,
        img: 'assets/santorini_hotel.png',
        pool: true,
        spa: true,
        dining: true,
        amenities: ['Caldera Sunset Views', 'Clifftop Infinity Pool', 'Santorini Wine Tasting', 'Mediterranean Fine Dining'],
        rating: 4.9,
        description: 'Perched high above the Caldera, Grace Hotel is a cliffside haven offering breath-taking Aegean sunset views, whitewashed suites, and an iconic infinity pool.',
        roomsLeft: 3,
        breakfast: 'Complimentary Mediterranean Champagne Breakfast',
        checkIn: '03:00 PM',
        checkOut: '12:00 PM',
        rooms: [
          { name: 'Deluxe Caldera View Room', multiplier: 1.0, description: 'Elegant double room with private terrace and sweeping caldera volcano views.', occupancy: '2 Adults' },
          { name: 'Grace Suite with Plunge Pool', multiplier: 1.5, description: 'Spacious whitewashed suite featuring a private heated infinity plunge pool.', occupancy: '2 Adults' },
          { name: 'The VIP Caldera Villa', multiplier: 2.5, description: 'Ultimate clifftop compound with a private sun deck, wellness room, and chef services.', occupancy: '4 Guests' }
        ]
      }
    ];

    // Agencies Database
    this.agencies = [
      {
        id: 'a-luxe',
        name: 'Bespoke Odyssey Designers',
        specialty: 'Luxury Itineraries & Yachts',
        location: 'Milan Office',
        rating: 4.9,
        tags: ['Yacht Charter', 'Honeymoons', 'Ultra-Luxury', 'Private Concierge']
      },
      {
        id: 'a-culture',
        name: 'Heritage Voyages Group',
        specialty: 'Heritage & Culture Tours',
        location: 'Tokyo Office',
        rating: 5.0,
        tags: ['Cultural Heritage', 'Art Guides', 'Historic Castles', 'Gastronomy']
      },
      {
        id: 'a-alpine',
        name: 'Peak Expeditions Geneva',
        specialty: 'Alpine Mountaineering & Heli-Ski',
        location: 'Geneva Office',
        rating: 4.8,
        tags: ['Alpine Chalets', 'Ski Expeditions', 'Mountain Guides', 'Adventure']
      },
      {
        id: 'a-romance',
        name: 'Elysian Romances',
        specialty: 'Honeymoons & Private Getaways',
        location: 'London Office',
        rating: 4.9,
        tags: ['Honeymoons', 'Romantic Villas', 'Island Escapes', 'VIP Lounge']
      },
      {
        id: 'a-veena',
        name: 'Veena World',
        specialty: 'Luxury Itineraries & World Tours',
        location: 'Mumbai Office, India',
        rating: 4.8,
        tags: ['World Tours', 'Custom Holidays', 'Group Travel', 'Family Packages']
      },
      {
        id: 'a-kesari',
        name: 'Kesari Tours',
        specialty: 'Group Departures & Heritage Tours',
        location: 'Pune Office, India',
        rating: 4.9,
        tags: ['Group Tours', 'Specialty Holidays', 'Chauffeur Services', 'Cuisine Guides']
      },
      {
        id: 'a-gtholidays',
        name: 'GT Holidays',
        specialty: 'Honeymoons & Luxury Custom Holidays',
        location: 'Chennai Office, India',
        rating: 4.7,
        tags: ['Honeymoons', 'Custom Itineraries', 'Luxury Resorts', 'Visa Concierge']
      },
      {
        id: 'a-akbar',
        name: 'Akbar Travels',
        specialty: 'Global Ticketing & Flight Passes',
        location: 'Kochi Office, India',
        rating: 4.8,
        tags: ['Flight Bookings', 'Visa Processing', 'Corporate Travel', '24/7 Helpline']
      },
      {
        id: 'a-traveltriangle',
        name: 'TravelTriangle',
        specialty: 'Bespoke Custom Packages & Honeymoons',
        location: 'Noida Office, India',
        rating: 4.6,
        tags: ['Custom Packages', 'Local Agents', 'Honeymoons', 'Budget Friendly']
      }
    ];
  }

  // Initialize App Elements
  init() {
    this.applyTheme();
    this.updateNavbarAuth();
    this.renderDestinations();
    this.renderFlights();
    this.renderHotels();
    this.renderAgencies();
    this.renderDashboard();
    this.initDates();

    if (this.currentUser && this.currentUser.role === 'admin') {
      this.navigateTo('admin');
    }

    // Attach transitionend listener to hero slider track for seamless looping
    const track = document.querySelector('.hero-slider-track');
    if (track) {
      track.addEventListener('transitionend', () => {
        const cloneIndex = this.heroBackgrounds.length;
        if (this.currentHeroBgIndex === cloneIndex) {
          track.style.transition = 'none';
          this.currentHeroBgIndex = 0;
          track.style.transform = 'translateX(0%)';
          // Force layout reflow
          track.offsetHeight;
          track.style.transition = '';
        }
      });
    }

    // Attach transitionend listener to flights slider track for seamless looping
    const flightsTrack = document.getElementById('flights-slider-track');
    if (flightsTrack) {
      flightsTrack.addEventListener('transitionend', () => {
        if (this.currentFlightsBgIndex === 2) {
          flightsTrack.style.transition = 'none';
          this.currentFlightsBgIndex = 0;
          flightsTrack.style.transform = 'translateX(0%)';
          // Force layout reflow
          flightsTrack.offsetHeight;
          flightsTrack.style.transition = '';
        }
      });
    }

    this.startHeroSlideshow();
    this.startFlightsSlideshow();
  }

  // Theme Management
  toggleTheme() {
    this.theme = this.theme === 'dark' ? 'light' : 'dark';
    localStorage.setItem('gd_travels_theme', this.theme);
    this.applyTheme();
  }

  applyTheme() {
    document.documentElement.setAttribute('data-theme', this.theme);
    const themeIcon = document.getElementById('theme-icon');
    if (themeIcon) {
      themeIcon.textContent = this.theme === 'dark' ? '☾' : '☀';
    }
    this.updateHeroBackground();
  }

  startHeroSlideshow() {
    this.stopHeroSlideshow();
    this.updateHeroBackground();
    this.heroIntervalId = setInterval(() => {
      const numSlides = this.heroBackgrounds.length + 1;
      this.currentHeroBgIndex = (this.currentHeroBgIndex + 1) % numSlides;
      this.updateHeroBackground();
    }, 3000);
  }

  stopHeroSlideshow() {
    if (this.heroIntervalId) {
      clearInterval(this.heroIntervalId);
      this.heroIntervalId = null;
    }
  }

  startFlightsSlideshow() {
    this.stopFlightsSlideshow();
    const track = document.getElementById('flights-slider-track');
    if (!track) return;
    track.style.transform = `translateX(-${this.currentFlightsBgIndex * 33.3333}%)`;
    this.flightsIntervalId = setInterval(() => {
      this.currentFlightsBgIndex = (this.currentFlightsBgIndex + 1) % 3;
      track.style.transform = `translateX(-${this.currentFlightsBgIndex * 33.3333}%)`;
    }, 3000);
  }

  stopFlightsSlideshow() {
    if (this.flightsIntervalId) {
      clearInterval(this.flightsIntervalId);
      this.flightsIntervalId = null;
    }
  }

  updateHeroBackground() {
    const track = document.querySelector('.hero-slider-track');
    if (!track) return;
    const numSlides = this.heroBackgrounds.length + 1;
    track.style.transform = `translateX(-${this.currentHeroBgIndex * (100 / numSlides)}%)`;
  }

  // Basic View Switcher (SPA router)
  navigateTo(viewId) {
    // Safety check: if admin is logged in, restrict to admin panel only
    if (this.currentUser && this.currentUser.role === 'admin' && viewId !== 'admin') {
      viewId = 'admin';
    }

    this.currentView = viewId;

    // Toggle admin mode layout active class
    const appContainer = document.getElementById('app-container');
    if (appContainer) {
      if (viewId === 'admin') {
        appContainer.classList.add('admin-mode-active');
      } else {
        appContainer.classList.remove('admin-mode-active');
      }
    }

    // Toggle active classes in Navbar
    const navLinks = document.querySelectorAll('.nav-link');
    navLinks.forEach(link => {
      link.classList.remove('active');
    });

    const activeNavLink = document.getElementById(`nav-${viewId}`);
    if (activeNavLink) {
      activeNavLink.classList.add('active');
    }

    // Toggle view section visibility
    const viewSections = document.querySelectorAll('.view-section');
    viewSections.forEach(section => {
      section.classList.remove('active');
      section.style.opacity = '0';
    });

    const activeSection = document.getElementById(`view-${viewId}`);
    if (activeSection) {
      activeSection.classList.add('active');
      setTimeout(() => {
        activeSection.style.opacity = '1';
      }, 50);
    }

    // Scroll to top of window
    window.scrollTo({ top: 0, behavior: 'smooth' });

    // Refresh Dashboard counters and list views
    if (viewId === 'dashboard') {
      this.renderDashboard();
    } else if (viewId === 'admin') {
      this.renderAdminView();
    }
  }

  // Home Page Search Tab selector
  setSearchTab(tabName) {
    this.currentSearchTab = tabName;

    // Toggle tab buttons
    const tabs = document.querySelectorAll('.search-tab');
    tabs.forEach(tab => tab.classList.remove('active'));
    document.getElementById(`tab-btn-${tabName}`).classList.add('active');

    // Toggle fields grids
    const fieldsGrids = document.querySelectorAll('.search-fields-grid');
    fieldsGrids.forEach(grid => grid.style.display = 'none');
    document.getElementById(`search-fields-${tabName}`).style.display = 'grid';
  }

  // Execute Homepage Search Widget Submit
  executeWidgetSearch() {
    if (this.currentSearchTab === 'flights') {
      const fromVal = document.getElementById('flight-search-from').value.toLowerCase();
      const toVal = document.getElementById('flight-search-to').value.toLowerCase();

      // Update flights filters based on search inputs
      this.navigateTo('flights');
      this.showToast('Searching luxury flight passes...');
    }
    else if (this.currentSearchTab === 'hotels') {
      const destVal = document.getElementById('hotel-search-dest').value.toLowerCase();

      // Navigate to hotels view
      this.navigateTo('hotels');

      // Prefilter location if input matches
      if (destVal.includes('kyoto') || destVal.includes('japan')) {
        document.getElementById('hotel-filter-location').value = 'Kyoto';
      } else if (destVal.includes('amalfi') || destVal.includes('italy')) {
        document.getElementById('hotel-filter-location').value = 'Amalfi';
      } else if (destVal.includes('swiss') || destVal.includes('alps')) {
        document.getElementById('hotel-filter-location').value = 'Swiss';
      } else if (destVal.includes('paris') || destVal.includes('france')) {
        document.getElementById('hotel-filter-location').value = 'Paris';
      } else if (destVal.includes('singapore')) {
        document.getElementById('hotel-filter-location').value = 'Singapore';
      } else if (destVal.includes('dubai') || destVal.includes('uae')) {
        document.getElementById('hotel-filter-location').value = 'Dubai';
      } else if (destVal.includes('york') || destVal.includes('usa')) {
        document.getElementById('hotel-filter-location').value = 'New York';
      } else if (destVal.includes('utah') || destVal.includes('desert')) {
        document.getElementById('hotel-filter-location').value = 'Utah';
      } else if (destVal.includes('london') || destVal.includes('uk')) {
        document.getElementById('hotel-filter-location').value = 'London';
      } else if (destVal.includes('maldives')) {
        document.getElementById('hotel-filter-location').value = 'Maldives';
      } else if (destVal.includes('thailand') || destVal.includes('kood')) {
        document.getElementById('hotel-filter-location').value = 'Thailand';
      } else if (destVal.includes('santorini') || destVal.includes('greece')) {
        document.getElementById('hotel-filter-location').value = 'Santorini';
      } else {
        document.getElementById('hotel-filter-location').value = 'all';
      }
      this.applyHotelFilters();
      this.showToast('Finding room sanctuaries...');
    }
    else if (this.currentSearchTab === 'agencies') {
      const query = document.getElementById('agency-search-query').value.toLowerCase();
      this.navigateTo('agencies');

      // Prefilter specialty if query matches keywords
      const specialtySelect = document.getElementById('agency-filter-specialty');
      if (query.includes('yacht') || query.includes('luxury')) {
        specialtySelect.value = 'Luxury Itineraries';
      } else if (query.includes('culture') || query.includes('heritage')) {
        specialtySelect.value = 'Heritage & Culture';
      } else if (query.includes('alpine') || query.includes('ski')) {
        specialtySelect.value = 'Alpine Mountaineering';
      } else if (query.includes('romance') || query.includes('honeymoon')) {
        specialtySelect.value = 'Honeymoons';
      } else {
        specialtySelect.value = 'all';
      }

      this.applyAgencyFilters();
      this.showToast('Connecting with elite designers...');
    }
  }

  // --- HOME DESTINATIONS RENDER ---
  filterDestinations(category, element) {
    this.filters.destCategory = category;

    // Toggle active state on buttons
    const buttons = document.querySelectorAll('#category-filter-bar .filter-btn');
    buttons.forEach(btn => btn.classList.remove('active'));
    element.classList.add('active');

    this.renderDestinations();
  }

  setDestFilter(category) {
    this.navigateTo('home');
    const filterBar = document.getElementById('category-filter-bar');
    if (filterBar) {
      const buttons = filterBar.querySelectorAll('.filter-btn');
      buttons.forEach(btn => {
        const text = btn.textContent.toLowerCase();
        if ((category === 'all' && text.includes('all')) ||
          (category === 'cultural' && text.includes('cultural')) ||
          (category === 'coastal' && text.includes('coastal')) ||
          (category === 'alpine' && text.includes('alpine'))) {
          this.filterDestinations(category, btn);
        }
      });
    }
  }

  renderDestinations() {
    const grid = document.getElementById('curated-locations-grid');
    if (!grid) return;

    grid.innerHTML = '';

    const filtered = this.filters.destCategory === 'all'
      ? this.destinations
      : this.destinations.filter(d => d.tag === this.filters.destCategory);

    filtered.forEach(d => {
      const card = document.createElement('div');
      card.className = 'location-card';
      card.id = d.id;

      // Set click listener to navigate to appropriate suite or flights booking
      card.addEventListener('click', () => {
        if (d.tag === 'cultural') {
          this.navigateTo('hotels');
          document.getElementById('hotel-filter-location').value = 'Kyoto';
          this.applyHotelFilters();
        } else if (d.tag === 'coastal') {
          this.navigateTo('hotels');
          document.getElementById('hotel-filter-location').value = 'Amalfi';
          this.applyHotelFilters();
        } else {
          this.navigateTo('hotels');
          document.getElementById('hotel-filter-location').value = 'Swiss';
          this.applyHotelFilters();
        }
      });

      card.innerHTML = `
        <img class="location-img" src="${d.img}" alt="${d.title}">
        <div class="location-overlay">
          <span class="location-tag">${d.tag}</span>
          <h3 class="location-card-title">${d.title}</h3>
          <div class="location-details">
            <div class="location-meta">
              <span>📍 ${d.location}</span>
              <span>⭐ ${d.rating.toFixed(1)}</span>
            </div>
            <div class="location-price">
              Suite from <span>$${d.price}</span>
            </div>
          </div>
        </div>
      `;
      grid.appendChild(card);
    });
  }

  // --- FLIGHT RESERVATIONS LOGIC ---
  updatePriceLabel(type, val) {
    const label = document.getElementById(`${type}-price-label`);
    if (label) {
      label.textContent = `$${parseInt(val).toLocaleString()}`;
    }
  }

  resetFlightFilters() {
    document.getElementById('flight-filter-airline').value = 'all';
    const slider = document.getElementById('flight-filter-price');
    if (slider) {
      slider.value = 5000;
      this.updatePriceLabel('flight', 5000);
    }
    document.getElementById('flight-filter-nonstop').checked = false;
    document.getElementById('flight-filter-amenities').checked = false;
    document.getElementById('flight-sort').value = 'price-asc';
    this.applyFlightFilters();
  }

  applyFlightFilters() {
    this.filters.flights.airline = document.getElementById('flight-filter-airline').value;
    const slider = document.getElementById('flight-filter-price');
    this.filters.flights.maxPrice = slider ? parseInt(slider.value) : 999999;
    this.filters.flights.nonstop = document.getElementById('flight-filter-nonstop').checked;
    this.filters.flights.amenities = document.getElementById('flight-filter-amenities').checked;
    this.filters.flights.sort = document.getElementById('flight-sort').value;

    this.renderFlights();
  }

  renderFlights() {
    const container = document.getElementById('flights-results-container');
    if (!container) return;

    container.innerHTML = '';

    // Perform Filtering
    let result = this.flights.filter(f => {
      if (this.filters.flights.airline !== 'all' && f.airline !== this.filters.flights.airline) return false;
      if (f.price > this.filters.flights.maxPrice) return false;
      if (this.filters.flights.nonstop && !f.nonstop) return false;
      if (this.filters.flights.amenities && !f.amenities) return false;
      return true;
    });

    // Sorting
    const sortVal = this.filters.flights.sort;
    if (sortVal === 'price-asc') {
      result.sort((a, b) => a.price - b.price);
    } else if (sortVal === 'price-desc') {
      result.sort((a, b) => b.price - a.price);
    } else if (sortVal === 'duration') {
      // Helper function to extract duration in minutes
      const getMins = dStr => {
        const parts = dStr.split(' ');
        const hrs = parseInt(parts[0].replace('h', '')) || 0;
        const mins = parts[1] ? parseInt(parts[1].replace('m', '')) : 0;
        return (hrs * 60) + mins;
      };
      result.sort((a, b) => getMins(a.duration) - getMins(b.duration));
    }

    if (result.length === 0) {
      container.innerHTML = `
        <div class="empty-bookings-box">
          <div class="empty-bookings-icon">🛬</div>
          <h3>No Flights Match Your Criteria</h3>
          <p>Try widening your budget or clearing amenity constraints.</p>
          <button class="btn-primary empty-bookings-btn" onclick="app.resetFlightFilters()">Reset Search Options</button>
        </div>
      `;
      return;
    }

    result.forEach(f => {
      const card = document.createElement('div');
      card.className = 'flight-card';
      card.id = `f-card-${f.id}`;

      card.innerHTML = `
        <div class="flight-card-main">
          <div class="flight-airline-info">
            <div class="airline-logo">${f.logo}</div>
            <div>
              <div class="airline-name">${f.airline}</div>
              <div class="airline-number">${f.number}</div>
            </div>
          </div>
          
          <div class="flight-timeline">
            <div class="timeline-point">
              <div class="point-time">${f.depTime}</div>
              <div class="point-city">${f.fromCity} (${f.fromCode})</div>
              <div class="point-airport" style="font-size: 0.7rem; color: var(--text-muted); max-width: 140px; margin: 0.25rem auto 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap;" title="${f.fromAirport}">${f.fromAirport}</div>
            </div>
            <div class="timeline-path">
              <div class="path-line"></div>
              <div class="path-duration">${f.duration}</div>
              <div style="font-size: 0.7rem; color: var(--primary); margin-top: 0.25rem; font-weight: 600;">
                ${f.layover}
              </div>
            </div>
            <div class="timeline-point">
              <div class="point-time">${f.arrTime}</div>
              <div class="point-city">${f.toCity} (${f.toCode})</div>
              <div class="point-airport" style="font-size: 0.7rem; color: var(--text-muted); max-width: 140px; margin: 0.25rem auto 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap;" title="${f.toAirport}">${f.toAirport}</div>
            </div>
          </div>
          
          <div class="flight-pricing-booking">
            <div style="font-size: 0.75rem; color: var(--text-secondary); text-transform: uppercase;">Business / First Class</div>
            <div class="flight-price">$${f.price}</div>
            <button class="btn-primary" id="btn-book-flight-${f.id}" onclick="app.openFlightBooking('${f.id}')">Book Flight</button>
          </div>
        </div>
        
        <div class="flight-card-details" style="display: flex; gap: 1.5rem; flex-wrap: wrap; margin-top: 1rem; padding-top: 1rem; border-top: 1px solid var(--border-color); font-size: 0.8rem; color: var(--text-secondary);">
          <div>📍 <strong>Distance:</strong> ${f.mileage || 'N/A'}</div>
          <div>✈ <strong>Aircraft:</strong> ${f.aircraft}</div>
          <div>💼 <strong>Baggage:</strong> ${f.baggage}</div>
          <div>🔄 <strong>Refunds:</strong> ${f.refundable}</div>
          <div>✨ <strong>Amenities:</strong> ${f.amenities ? 'Wi-Fi & Flatbed Included' : 'Standard First Services'}</div>
        </div>
      `;
      container.appendChild(card);
    });
  }

  // --- HOTEL RESERVATIONS LOGIC ---
  resetHotelFilters() {
    document.getElementById('hotel-filter-location').value = 'all';
    const slider = document.getElementById('hotel-filter-price');
    if (slider) {
      slider.value = 3000;
      this.updatePriceLabel('hotel', 3000);
    }
    document.getElementById('hotel-filter-pool').checked = false;
    document.getElementById('hotel-filter-spa').checked = false;
    document.getElementById('hotel-filter-dining').checked = false;
    document.getElementById('hotel-sort').value = 'rating-desc';
    this.applyHotelFilters();
  }

  applyHotelFilters() {
    this.filters.hotels.location = document.getElementById('hotel-filter-location').value;
    const slider = document.getElementById('hotel-filter-price');
    this.filters.hotels.maxPrice = slider ? parseInt(slider.value) : 999999;
    this.filters.hotels.pool = document.getElementById('hotel-filter-pool').checked;
    this.filters.hotels.spa = document.getElementById('hotel-filter-spa').checked;
    this.filters.hotels.dining = document.getElementById('hotel-filter-dining').checked;
    this.filters.hotels.sort = document.getElementById('hotel-sort').value;

    this.renderHotels();
  }

  renderHotels() {
    const container = document.getElementById('hotels-results-container');
    if (!container) return;

    container.innerHTML = '';

    // Filter
    let result = this.hotels.filter(h => {
      if (this.filters.hotels.location !== 'all' && !h.location.includes(this.filters.hotels.location)) return false;
      if (h.basePrice > this.filters.hotels.maxPrice) return false;
      if (this.filters.hotels.pool && !h.pool) return false;
      if (this.filters.hotels.spa && !h.spa) return false;
      if (this.filters.hotels.dining && !h.dining) return false;
      return true;
    });

    // Sort
    const sortVal = this.filters.hotels.sort;
    if (sortVal === 'rating-desc') {
      result.sort((a, b) => b.stars - a.stars);
    } else if (sortVal === 'price-asc') {
      result.sort((a, b) => a.basePrice - b.basePrice);
    } else if (sortVal === 'price-desc') {
      result.sort((a, b) => b.basePrice - a.basePrice);
    }

    if (result.length === 0) {
      container.innerHTML = `
        <div class="empty-bookings-box">
          <div class="empty-bookings-icon">🏖</div>
          <h3>No Sanctuary Found</h3>
          <p>Try widening your nightly budget or updating amenity checkboxes.</p>
          <button class="btn-primary empty-bookings-btn" onclick="app.resetHotelFilters()">Reset Hotel Search</button>
        </div>
      `;
      return;
    }

    result.forEach(h => {
      const card = document.createElement('div');
      card.className = 'hotel-card';
      card.id = `h-card-${h.id}`;

      const starIcons = '★'.repeat(h.stars) + '☆'.repeat(5 - h.stars);

      card.innerHTML = `
        <div class="hotel-card-main-layout">
          <div class="hotel-img-wrapper">
            <img class="hotel-img" src="${h.img}" alt="${h.name}">
            ${h.roomsLeft ? `<span class="hotel-rooms-left-badge" style="position: absolute; top: 1rem; left: 1rem; background: var(--primary); color: var(--bg-primary); padding: 0.25rem 0.75rem; border-radius: 1rem; font-size: 0.75rem; font-weight: 700; z-index: 2;">Only ${h.roomsLeft} Suites Left</span>` : ''}
          </div>
          <div class="hotel-info-pane">
            <div>
              <div style="display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 0.5rem;">
                <div class="hotel-stars">${starIcons}</div>
                ${h.rating ? `<span style="font-size: 0.85rem; font-weight: 700; color: var(--primary); background: var(--input-bg); border: 1px solid var(--border-color); padding: 0.15rem 0.5rem; border-radius: 0.25rem;">⭐ ${h.rating.toFixed(1)} / 5.0</span>` : ''}
              </div>
              <h3 class="hotel-name">${h.name}</h3>
              <div class="hotel-location">📍 ${h.location}</div>
              
              ${h.description ? `<p style="font-size: 0.85rem; color: var(--text-secondary); margin: 0.75rem 0; line-height: 1.4; text-align: left;">${h.description}</p>` : ''}
              
              <div class="hotel-amenities" style="text-align: left;">
                ${h.amenities.map(a => `<span class="amenity-tag">${a}</span>`).join('')}
              </div>
              
              <div class="hotel-extra-details" style="display: flex; gap: 1rem; flex-wrap: wrap; margin-top: 0.75rem; font-size: 0.75rem; color: var(--text-muted); border-top: 1px solid var(--border-color); padding-top: 0.75rem; text-align: left;">
                ${h.breakfast ? `<div>🍳 <strong>Breakfast:</strong> ${h.breakfast}</div>` : ''}
                ${h.checkIn ? `<div>🕒 <strong>Check-In:</strong> ${h.checkIn} | <strong>Check-Out:</strong> ${h.checkOut}</div>` : ''}
              </div>
            </div>
            
            <div class="hotel-checkout-section">
              <div class="hotel-price-box">
                <span class="hotel-rate-desc">Elite Suite from</span>
                <span class="hotel-rate">$${h.basePrice} <span style="font-size: 0.85rem; font-weight: normal; color: var(--text-secondary);">/ night</span></span>
              </div>
              <button class="btn-primary" style="background: linear-gradient(135deg, var(--secondary), #059669); box-shadow: 0 4px 15px var(--secondary-glow);" id="btn-toggle-rooms-${h.id}" onclick="app.toggleRoomsList('${h.id}')">View Suites & Rates ▾</button>
            </div>
          </div>
        </div>
        
        <div class="hotel-rooms-collapse" id="rooms-list-${h.id}" style="display: none; border-top: 1px solid var(--border-color); padding: 1.5rem; background: rgba(0, 0, 0, 0.15);">
          <h4 style="font-size: 0.9rem; color: var(--primary); margin-bottom: 1rem; text-align: left; font-weight: 700; text-transform: uppercase; letter-spacing: 0.05em;">Available Sanctuaries & Suites</h4>
          <div style="display: flex; flex-direction: column; gap: 1rem;">
            ${h.rooms.map(r => `
              <div class="room-row-item" style="display: flex; justify-content: space-between; align-items: center; background: var(--bg-secondary); border: 1px solid var(--border-color); border-radius: 0.75rem; padding: 1rem; transition: var(--transition-smooth); text-align: left;">
                <div style="flex: 1; padding-right: 1.5rem;">
                  <div style="display: flex; align-items: center; gap: 0.75rem; margin-bottom: 0.25rem; flex-wrap: wrap;">
                    <h5 style="font-size: 1.05rem; font-weight: 700; margin: 0; color: var(--text-primary);">${r.name}</h5>
                    <span style="font-size: 0.7rem; font-weight: 600; color: var(--primary); background: var(--primary-glow); padding: 0.15rem 0.5rem; border-radius: 1rem; border: 1px solid rgba(197, 168, 128, 0.2);">👤 Max ${r.occupancy}</span>
                  </div>
                  <p style="font-size: 0.8rem; color: var(--text-secondary); margin: 0;">${r.description}</p>
                </div>
                <div style="display: flex; align-items: center; gap: 1.5rem; justify-content: flex-end; flex-wrap: wrap;">
                  <div style="text-align: right;">
                    <span style="font-size: 0.7rem; color: var(--text-muted); display: block; text-transform: uppercase; font-weight: 600;">Nightly Rate</span>
                    <span style="font-size: 1.25rem; font-weight: 800; color: var(--text-primary);">$${Math.round(h.basePrice * r.multiplier)} <span style="font-size: 0.8rem; font-weight: normal; color: var(--text-secondary);">/ night</span></span>
                  </div>
                  <button class="btn-primary" style="padding: 0.5rem 1.25rem; font-size: 0.8rem; background: linear-gradient(135deg, var(--primary), var(--primary-hover));" onclick="app.openHotelBooking('${h.id}', '${r.name}')">Book Suite</button>
                </div>
              </div>
            `).join('')}
          </div>
        </div>
      `;
      container.appendChild(card);
    });
  }

  toggleRoomsList(hotelId) {
    const list = document.getElementById(`rooms-list-${hotelId}`);
    const btn = document.getElementById(`btn-toggle-rooms-${hotelId}`);
    if (list.style.display === 'none') {
      list.style.display = 'block';
      btn.innerHTML = 'Hide Suites & Rates ▴';
      btn.style.background = 'var(--bg-tertiary)';
      btn.style.borderColor = 'var(--primary)';
    } else {
      list.style.display = 'none';
      btn.innerHTML = 'View Suites & Rates ▾';
      btn.style.background = 'linear-gradient(135deg, var(--secondary), #059669)';
    }
  }

  // --- AGENCIES DIRECTORY LOGIC ---
  applyAgencyFilters() {
    this.filters.agencies.specialty = document.getElementById('agency-filter-specialty').value;
    this.filters.agencies.region = document.getElementById('agency-filter-region').value;

    this.renderAgencies();
  }

  renderAgencies() {
    const container = document.getElementById('agencies-results-container');
    if (!container) return;

    container.innerHTML = '';

    // Filter
    let result = this.agencies.filter(a => {
      if (this.filters.agencies.specialty !== 'all' && !a.specialty.includes(this.filters.agencies.specialty)) return false;
      if (this.filters.agencies.region !== 'all' && !a.location.includes(this.filters.agencies.region)) return false;
      return true;
    });

    if (result.length === 0) {
      container.innerHTML = `
        <div class="empty-bookings-box" style="grid-column: 1 / -1;">
          <div class="empty-bookings-icon">🤝</div>
          <h3>No Consultation Agencies Found</h3>
          <p>Try resetting the specialty or global location filters.</p>
        </div>
      `;
      return;
    }

    result.forEach(a => {
      const card = document.createElement('div');
      card.className = 'agency-card';
      card.id = `a-card-${a.id}`;

      const starIcons = '★'.repeat(Math.floor(a.rating)) + '☆'.repeat(5 - Math.floor(a.rating));

      card.innerHTML = `
        <div class="agency-logo-container">💼</div>
        <h3 class="agency-name">${a.name}</h3>
        <div class="agency-rating">${starIcons} <span style="color: var(--text-primary); font-weight: 700; font-size: 0.85rem; margin-left: 0.25rem;">${a.rating.toFixed(1)}</span></div>
        <p class="agency-specialty">${a.specialty}</p>
        
        <div class="agency-tags">
          ${a.tags.map(t => `<span class="agency-tag">${t}</span>`).join('')}
        </div>
        
        <div style="font-size: 0.8rem; color: var(--text-secondary); margin-bottom: 1.25rem;">📍 ${a.location}</div>
        
        <button class="btn-primary" style="background: linear-gradient(135deg, var(--warning), #d97706); box-shadow: 0 4px 15px rgba(245, 158, 11, 0.2);" id="btn-book-agency-${a.id}" onclick="app.openAgencyBooking('${a.id}')">Book Consultation</button>
      `;
      container.appendChild(card);
    });
  }

  // --- BOOKING MODALS OPEN / CLOSE ---
  openModal(modalId) {
    document.getElementById(modalId).classList.add('active');
  }

  closeModal(modalId) {
    document.getElementById(modalId).classList.remove('active');
  }

  openFlightBooking(flightId) {
    if (!this.currentUser) {
      this.pendingBookingAction = { type: 'flight', id: flightId };
      this.showToast('Please sign in or register to complete your reservation.');
      this.openAuthModal();
      return;
    }

    this.selectedFlight = this.flights.find(f => f.id === flightId);
    if (!this.selectedFlight) return;

    document.getElementById('modal-flight-airline').textContent = this.selectedFlight.airline;
    document.getElementById('modal-flight-price').textContent = `$${this.selectedFlight.price}`;
    document.getElementById('modal-flight-path').innerHTML = `${this.selectedFlight.fromCity} (${this.selectedFlight.fromCode}) &rarr; ${this.selectedFlight.toCity} (${this.selectedFlight.toCode})`;
    document.getElementById('modal-flight-details').textContent = `${this.selectedFlight.nonstop ? 'Non-Stop' : '1 Connection'} (${this.selectedFlight.duration})`;

    // Auto-fill passenger details from logged-in user
    document.getElementById('f-passenger-name').value = this.currentUser.name;
    document.getElementById('f-passenger-passport').value = '';

    this.openModal('flight-booking-modal');
  }

  async confirmFlightBooking() {
    if (!this.currentUser) return;

    const passengerName = document.getElementById('f-passenger-name').value;
    const passport = document.getElementById('f-passenger-passport').value;
    const seat = document.getElementById('f-seat-pref').value;

    if (!passengerName || !passport) {
      this.showToast('Please fill out all required passenger details.', 'warning');
      return;
    }

    const bookingId = 'TXN-' + Math.floor(100000 + Math.random() * 900000);
    const newBooking = {
      id: bookingId,
      userEmail: this.currentUser.email,
      flight: this.selectedFlight,
      passenger: passengerName,
      passport: passport,
      seat: seat,
      dateBooked: new Date().toLocaleDateString()
    };

    await this.db.bookings_flights.insertOne(newBooking);
    this.closeModal('flight-booking-modal');
    this.showToast(`Flight pass ${newBooking.flight.number} confirmed successfully!`);

    // Redirect to Dashboard
    setTimeout(() => {
      this.navigateTo('dashboard');
    }, 1000);
  }

  openHotelBooking(hotelId, preselectedRoomName) {
    if (!this.currentUser) {
      this.pendingBookingAction = { type: 'hotel', id: hotelId, meta: preselectedRoomName };
      this.showToast('Please sign in or register to complete your reservation.');
      this.openAuthModal();
      return;
    }

    this.selectedHotel = this.hotels.find(h => h.id === hotelId);
    if (!this.selectedHotel) return;

    document.getElementById('modal-hotel-name').textContent = this.selectedHotel.name;
    document.getElementById('modal-hotel-location').textContent = `📍 ${this.selectedHotel.location}`;
    
    // Dynamically populate room options
    const roomSelect = document.getElementById('h-room-type');
    roomSelect.innerHTML = '';
    this.selectedHotel.rooms.forEach(r => {
      const option = document.createElement('option');
      option.value = r.name;
      option.setAttribute('data-multiplier', r.multiplier);
      option.textContent = `${r.name} ($${Math.round(this.selectedHotel.basePrice * r.multiplier)} / night)`;
      roomSelect.appendChild(option);
    });

    if (preselectedRoomName) {
      roomSelect.value = preselectedRoomName;
    } else {
      roomSelect.selectedIndex = 0;
    }

    this.updateHotelModalPrice();

    // Auto-fill guest name
    document.getElementById('h-guest-name').value = this.currentUser.name;

    this.openModal('hotel-booking-modal');
  }

  updateHotelModalPrice() {
    if (!this.selectedHotel) return;
    const roomSelect = document.getElementById('h-room-type');
    const selectedOption = roomSelect.options[roomSelect.selectedIndex];
    const multiplier = parseFloat(selectedOption.getAttribute('data-multiplier'));

    const pricePerNight = Math.round(this.selectedHotel.basePrice * multiplier);
    document.getElementById('modal-hotel-price').textContent = `$${pricePerNight} / night`;
  }

  async confirmHotelBooking() {
    if (!this.currentUser) return;

    const guestName = document.getElementById('h-guest-name').value;
    const checkin = document.getElementById('h-checkin').value;
    const checkout = document.getElementById('h-checkout').value;
    const roomSelect = document.getElementById('h-room-type');
    const roomName = roomSelect.value;

    if (!guestName || !checkin || !checkout) {
      this.showToast('Please compile all guest details and checkin date fields.', 'warning');
      return;
    }

    // Date computation
    const date1 = new Date(checkin);
    const date2 = new Date(checkout);
    const timeDiff = date2.getTime() - date1.getTime();
    const nights = Math.max(1, Math.ceil(timeDiff / (1000 * 3600 * 24)));

    const selectedOption = roomSelect.options[roomSelect.selectedIndex];
    const multiplier = parseFloat(selectedOption.getAttribute('data-multiplier'));
    const pricePerNight = Math.round(this.selectedHotel.basePrice * multiplier);
    const totalCost = pricePerNight * nights;

    const reservationId = 'RES-' + Math.floor(100000 + Math.random() * 900000);
    const newReservation = {
      id: reservationId,
      userEmail: this.currentUser.email,
      hotel: this.selectedHotel,
      guest: guestName,
      checkin: checkin,
      checkout: checkout,
      room: roomName,
      nights: nights,
      cost: totalCost,
      dateBooked: new Date().toLocaleDateString()
    };

    await this.db.bookings_hotels.insertOne(newReservation);
    this.closeModal('hotel-booking-modal');
    this.showToast(`Sanctuary reserved successfully at ${newReservation.hotel.name}!`);

    setTimeout(() => {
      this.navigateTo('dashboard');
    }, 1000);
  }

  openAgencyBooking(agencyId) {
    if (!this.currentUser) {
      this.pendingBookingAction = { type: 'agency', id: agencyId };
      this.showToast('Please sign in or register to complete your reservation.');
      this.openAuthModal();
      return;
    }

    this.selectedAgency = this.agencies.find(a => a.id === agencyId);
    if (!this.selectedAgency) return;

    document.getElementById('modal-agency-name').textContent = this.selectedAgency.name;
    document.getElementById('modal-agency-specialty').textContent = `Specialty: ${this.selectedAgency.specialty}`;

    // Auto-fill client credentials
    document.getElementById('a-client-name').value = this.currentUser.name;
    document.getElementById('a-client-email').value = this.currentUser.email;

    this.openModal('agency-booking-modal');
  }

  async confirmAgencyBooking() {
    if (!this.currentUser) return;

    const clientName = document.getElementById('a-client-name').value;
    const email = document.getElementById('a-client-email').value;
    const consultType = document.getElementById('a-consult-type').value;
    const date = document.getElementById('a-date').value;
    const time = document.getElementById('a-time').value;

    if (!clientName || !email || !date) {
      this.showToast('Please fill out consultation scheduling details.', 'warning');
      return;
    }

    const consultId = 'CON-' + Math.floor(100000 + Math.random() * 900000);
    const newConsult = {
      id: consultId,
      userEmail: this.currentUser.email,
      agency: this.selectedAgency,
      client: clientName,
      email: email,
      type: consultType,
      date: date,
      time: time,
      dateBooked: new Date().toLocaleDateString()
    };

    await this.db.bookings_agencies.insertOne(newConsult);
    this.closeModal('agency-booking-modal');
    this.showToast(`Consultation scheduled with ${newConsult.agency.name}!`);

    setTimeout(() => {
      this.navigateTo('dashboard');
    }, 1000);
  }

  // --- DASHBOARD RENDER & DATA PERSISTENCE ---
  async cancelBooking(type, id) {
    let collectionName = '';
    if (type === 'flights') collectionName = 'bookings_flights';
    else if (type === 'hotels') collectionName = 'bookings_hotels';
    else if (type === 'agencies') collectionName = 'bookings_agencies';

    if (collectionName) {
      await this.db[collectionName].deleteOne({ id: id });
    }

    await this.renderDashboard();
    this.showToast(`Booking ${id} cancelled successfully.`);
  }

  async renderDashboard() {
    const userEmail = this.currentUser ? this.currentUser.email : '';
    const userFlights = await this.db.bookings_flights.find({ userEmail: userEmail });
    const userHotels = await this.db.bookings_hotels.find({ userEmail: userEmail });
    const userAgencies = await this.db.bookings_agencies.find({ userEmail: userEmail });

    // Update counters
    const flightsCount = document.getElementById('stats-flights-count');
    const hotelsCount = document.getElementById('stats-hotels-count');
    const agenciesCount = document.getElementById('stats-agencies-count');

    if (flightsCount) flightsCount.textContent = userFlights.length;
    if (hotelsCount) hotelsCount.textContent = userHotels.length;
    if (agenciesCount) agenciesCount.textContent = userAgencies.length;

    // Render Flight Boarding Passes
    const flightsList = document.getElementById('booked-flights-list');
    if (flightsList) {
      flightsList.innerHTML = '';
      if (userFlights.length === 0) {
        flightsList.innerHTML = `
          <div class="empty-bookings-box">
            <div class="empty-bookings-icon">✈</div>
            <h3>No Scheduled Flight Paths</h3>
            <p>Ready to depart? Choose your business/first-class seat now.</p>
            <button class="btn-primary empty-bookings-btn" onclick="app.navigateTo('flights')">Search Luxury Flights</button>
          </div>
        `;
      } else {
        userFlights.forEach(b => {
          const pass = document.createElement('div');
          pass.className = 'booked-ticket';
          pass.id = `booked-txn-${b.id}`;

          pass.innerHTML = `
            <div class="ticket-main">
              <div class="ticket-header">
                <span class="ticket-badge flight">Flight Ticket</span>
                <span class="ticket-id">${b.id}</span>
              </div>
              <div class="ticket-body">
                <div class="ticket-info-group">
                  <label>Passenger</label>
                  <span>${b.passenger}</span>
                </div>
                <div class="ticket-info-group">
                  <label>Carrier / Flight</label>
                  <span>${b.flight.airline} (${b.flight.number})</span>
                </div>
                <div class="ticket-info-group">
                  <label>Route</label>
                  <span>${b.flight.fromCode} &rarr; ${b.flight.toCode}</span>
                </div>
                <div class="ticket-info-group">
                  <label>Schedule</label>
                  <span>${b.flight.depTime} (${b.flight.duration})</span>
                </div>
                <div class="ticket-info-group">
                  <label>Suite / Seat</label>
                  <span>${b.seat}</span>
                </div>
                <div class="ticket-info-group">
                  <label>Price</label>
                  <span>$${b.flight.price}</span>
                </div>
              </div>
            </div>
            <div class="ticket-side">
              <div class="barcode-mock"></div>
              <div style="font-size: 0.8rem; font-weight: 700; text-transform: uppercase; color: var(--text-secondary); margin-bottom: 0.5rem;">G&D Lounge Pass</div>
              <button class="btn-secondary" style="border-color: var(--accent); color: var(--accent); padding: 0.4rem 0.75rem; font-size: 0.75rem; width: 100%;" onclick="app.cancelBooking('flights', '${b.id}')">Cancel Flight</button>
            </div>
          `;
          flightsList.appendChild(pass);
        });
      }
    }

    // Render Hotel Reservations
    const hotelsList = document.getElementById('booked-hotels-list');
    if (hotelsList) {
      hotelsList.innerHTML = '';
      if (userHotels.length === 0) {
        hotelsList.innerHTML = `
          <div class="empty-bookings-box">
            <div class="empty-bookings-icon">🏨</div>
            <h3>No Active Sanctuary Bookings</h3>
            <p>Retreat in style. Book a luxury clifftop suite or mountain lodge.</p>
            <button class="btn-primary empty-bookings-btn" style="background: linear-gradient(135deg, var(--secondary), #059669);" onclick="app.navigateTo('hotels')">Book Boutique Rooms</button>
          </div>
        `;
      } else {
        userHotels.forEach(b => {
          const pass = document.createElement('div');
          pass.className = 'booked-ticket';
          pass.id = `booked-res-${b.id}`;

          pass.innerHTML = `
            <div class="ticket-main">
              <div class="ticket-header">
                <span class="ticket-badge hotel">Hotel Sanctuary Reservation</span>
                <span class="ticket-id">${b.id}</span>
              </div>
              <div class="ticket-body">
                <div class="ticket-info-group">
                  <label>Guest Name</label>
                  <span>${b.guest}</span>
                </div>
                <div class="ticket-info-group">
                  <label>Sanctuary Sanctum</label>
                  <span>${b.hotel.name}</span>
                </div>
                <div class="ticket-info-group">
                  <label>Location</label>
                  <span>${b.hotel.location}</span>
                </div>
                <div class="ticket-info-group">
                  <label>Suite Class</label>
                  <span>${b.room}</span>
                </div>
                <div class="ticket-info-group">
                  <label>Dates & Nights</label>
                  <span>${b.checkin} to ${b.checkout} (${b.nights} Nights)</span>
                </div>
                <div class="ticket-info-group">
                  <label>Total Price Paid</label>
                  <span>$${b.cost}</span>
                </div>
              </div>
            </div>
            <div class="ticket-side">
              <div class="barcode-mock"></div>
              <div style="font-size: 0.8rem; font-weight: 700; text-transform: uppercase; color: var(--text-secondary); margin-bottom: 0.5rem;">Reserved Suite</div>
              <button class="btn-secondary" style="border-color: var(--accent); color: var(--accent); padding: 0.4rem 0.75rem; font-size: 0.75rem; width: 100%;" onclick="app.cancelBooking('hotels', '${b.id}')">Cancel Sanctuary</button>
            </div>
          `;
          hotelsList.appendChild(pass);
        });
      }
    }

    // Render Agency Consultations
    const agenciesList = document.getElementById('booked-agencies-list');
    if (agenciesList) {
      agenciesList.innerHTML = '';
      if (userAgencies.length === 0) {
        agenciesList.innerHTML = `
          <div class="empty-bookings-box">
            <div class="empty-bookings-icon">🤝</div>
            <h3>No Scheduled Consultations</h3>
            <p>Partner with an elite itinerary designer to construct custom voyages.</p>
            <button class="btn-primary empty-bookings-btn" style="background: linear-gradient(135deg, var(--warning), #d97706);" onclick="app.navigateTo('agencies')">Find Travel Agencies</button>
          </div>
        `;
      } else {
        userAgencies.forEach(b => {
          const pass = document.createElement('div');
          pass.className = 'booked-ticket';
          pass.id = `booked-con-${b.id}`;

          pass.innerHTML = `
            <div class="ticket-main">
              <div class="ticket-header">
                <span class="ticket-badge agency">Agency consultation Booking</span>
                <span class="ticket-id">${b.id}</span>
              </div>
              <div class="ticket-body">
                <div class="ticket-info-group">
                  <label>Client Name</label>
                  <span>${b.client} (${b.email})</span>
                </div>
                <div class="ticket-info-group">
                  <label>Agency Team</label>
                  <span>${b.agency.name}</span>
                </div>
                <div class="ticket-info-group">
                  <label>Consult Type</label>
                  <span>${b.type}</span>
                </div>
                <div class="ticket-info-group">
                  <label>Office / Region</label>
                  <span>${b.agency.location}</span>
                </div>
                <div class="ticket-info-group">
                  <label>Date Scheduled</label>
                  <span>${b.date}</span>
                </div>
                <div class="ticket-info-group">
                  <label>Time Scheduled</label>
                  <span>${b.time}</span>
                </div>
              </div>
            </div>
            <div class="ticket-side">
              <div class="barcode-mock"></div>
              <div style="font-size: 0.8rem; font-weight: 700; text-transform: uppercase; color: var(--text-secondary); margin-bottom: 0.5rem;">Itinerary Vault</div>
              <button class="btn-secondary" style="border-color: var(--accent); color: var(--accent); padding: 0.4rem 0.75rem; font-size: 0.75rem; width: 100%;" onclick="app.cancelBooking('agencies', '${b.id}')">Cancel Session</button>
            </div>
          `;
          agenciesList.appendChild(pass);
        });
      }
    }
  }

  // --- ADMIN PANEL CONTROLLER & LOGIC ---
  async renderAdminView() {
    // Safety check: ensure user is admin
    if (!this.currentUser || this.currentUser.role !== 'admin') {
      this.showToast('Access denied: Administrator permissions required.', 'error');
      this.navigateTo('home');
      return;
    }

    // Retrieve all datasets from simulated MongoDB database
    const allUsers = await this.db.users.find({});
    const allFlights = await this.db.bookings_flights.find({});
    const allHotels = await this.db.bookings_hotels.find({});

    // Update Admin dashboard counters
    const adminUsersCount = document.getElementById('admin-users-count');
    const adminFlightsCount = document.getElementById('admin-flights-count');
    const adminHotelsCount = document.getElementById('admin-hotels-count');

    if (adminUsersCount) adminUsersCount.textContent = allUsers.length;
    if (adminFlightsCount) adminFlightsCount.textContent = allFlights.length;
    if (adminHotelsCount) adminHotelsCount.textContent = allHotels.length;

    // 1. Populate Users Table
    const usersTableBody = document.getElementById('admin-users-table-body');
    if (usersTableBody) {
      usersTableBody.innerHTML = '';
      if (allUsers.length === 0) {
        usersTableBody.innerHTML = `<tr><td colspan="6" style="text-align: center; color: var(--text-muted);">No users in database.</td></tr>`;
      } else {
        allUsers.forEach(u => {
          const row = document.createElement('tr');
          const isCurrentAdmin = u.email === this.currentUser.email;
          const roleClass = u.role === 'admin' ? 'admin' : 'user';
          
          row.innerHTML = `
            <td><strong>${u.name}</strong></td>
            <td>${u.email}</td>
            <td>${u.mobile}</td>
            <td>${u.address}</td>
            <td><span class="admin-role-badge ${roleClass}">${u.role || 'user'}</span></td>
            <td>
              ${isCurrentAdmin ? `<span style="font-size: 0.8rem; color: var(--text-muted); font-style: italic;">Active Session</span>` : `
                <button class="btn-danger" onclick="app.adminDeleteUser('${u.email}')">Delete User</button>
              `}
            </td>
          `;
          usersTableBody.appendChild(row);
        });
      }
    }

    // 2. Populate Flight Bookings Table
    const flightsTableBody = document.getElementById('admin-flights-table-body');
    if (flightsTableBody) {
      flightsTableBody.innerHTML = '';
      if (allFlights.length === 0) {
        flightsTableBody.innerHTML = `<tr><td colspan="8" style="text-align: center; color: var(--text-muted);">No active flight reservations.</td></tr>`;
      } else {
        allFlights.forEach(f => {
          const row = document.createElement('tr');
          row.innerHTML = `
            <td><code style="font-family: monospace; font-size: 0.85rem;">${f.id}</code></td>
            <td><strong>${f.passenger}</strong></td>
            <td>${f.userEmail}</td>
            <td>${f.flight.airline} (${f.flight.number})</td>
            <td>${f.flight.fromCode} &rarr; ${f.flight.toCode}</td>
            <td>${f.seat}</td>
            <td style="color: var(--primary); font-weight: 700;">$${f.flight.price}</td>
            <td>
              <button class="btn-danger" onclick="app.adminCancelFlight('${f.id}')">Cancel Flight</button>
            </td>
          `;
          flightsTableBody.appendChild(row);
        });
      }
    }

    // 3. Populate Hotel Bookings Table
    const hotelsTableBody = document.getElementById('admin-hotels-table-body');
    if (hotelsTableBody) {
      hotelsTableBody.innerHTML = '';
      if (allHotels.length === 0) {
        hotelsTableBody.innerHTML = `<tr><td colspan="8" style="text-align: center; color: var(--text-muted);">No active hotel sanctuary reservations.</td></tr>`;
      } else {
        allHotels.forEach(h => {
          const row = document.createElement('tr');
          row.innerHTML = `
            <td><code style="font-family: monospace; font-size: 0.85rem;">${h.id}</code></td>
            <td><strong>${h.guest}</strong></td>
            <td>${h.userEmail}</td>
            <td>${h.hotel.name}</td>
            <td>${h.room}</td>
            <td>${h.nights} Nights</td>
            <td style="color: #10b981; font-weight: 700;">$${h.cost}</td>
            <td>
              <button class="btn-danger" onclick="app.adminCancelHotel('${h.id}')">Cancel Suite</button>
            </td>
          `;
          hotelsTableBody.appendChild(row);
        });
      }
    }
  }

  async adminDeleteUser(email) {
    if (confirm(`Are you sure you want to permanently delete the user account "${email}"? This action is irreversible.`)) {
      await this.db.users.deleteOne({ email: email });
      // Also delete user's bookings to keep DB clean (cascade deletion)
      const userFlights = await this.db.bookings_flights.find({ userEmail: email });
      for (const f of userFlights) {
        await this.db.bookings_flights.deleteOne({ id: f.id });
      }
      const userHotels = await this.db.bookings_hotels.find({ userEmail: email });
      for (const h of userHotels) {
        await this.db.bookings_hotels.deleteOne({ id: h.id });
      }

      this.showToast(`User account ${email} deleted successfully.`, 'error');
      await this.renderAdminView();
    }
  }

  async adminCancelFlight(bookingId) {
    if (confirm(`Are you sure you want to cancel flight ticket ${bookingId}?`)) {
      await this.db.bookings_flights.deleteOne({ id: bookingId });
      this.showToast(`Flight pass ${bookingId} cancelled successfully.`, 'error');
      await this.renderAdminView();
    }
  }

  async adminCancelHotel(reservationId) {
    if (confirm(`Are you sure you want to cancel hotel reservation ${reservationId}?`)) {
      await this.db.bookings_hotels.deleteOne({ id: reservationId });
      this.showToast(`Hotel sanctum reservation ${reservationId} cancelled successfully.`, 'error');
      await this.renderAdminView();
    }
  }

  // Toast Notification Utility
  showToast(message, type = 'success') {
    const container = document.getElementById('toast-container');
    if (!container) return;

    const toast = document.createElement('div');
    toast.className = `toast ${type}`;
    const icon = type === 'error' ? '❌' : (type === 'warning' ? '⚠️' : '✨');
    toast.innerHTML = `
      <span style="font-size: 1.25rem;">${icon}</span>
      <span>${message}</span>
    `;

    // Dynamic style based on type
    if (type === 'error') {
      toast.style.borderLeft = '4px solid #ef4444';
      toast.style.borderColor = 'rgba(239, 68, 68, 0.4)';
    } else if (type === 'warning') {
      toast.style.borderLeft = '4px solid #f59e0b';
      toast.style.borderColor = 'rgba(245, 158, 11, 0.4)';
    }

    container.appendChild(toast);

    // Auto-remove toast after 5s
    setTimeout(() => {
      toast.style.opacity = '0';
      toast.style.transform = 'translateY(10px)';
      setTimeout(() => {
        toast.remove();
      }, 300);
    }, 4700);
  }
  // Initialize Input Dates
  initDates() {
    const today = new Date();
    const tomorrow = new Date(today);
    tomorrow.setDate(tomorrow.getDate() + 1);
    const nextWeek = new Date(today);
    nextWeek.setDate(nextWeek.getDate() + 8);
    const nextMonth = new Date(today);
    nextMonth.setDate(nextMonth.getDate() + 30);

    const formatDate = d => d.toISOString().split('T')[0];

    // Flight search date
    const fSearchDate = document.getElementById('flight-search-date');
    if (fSearchDate) fSearchDate.value = formatDate(tomorrow);

    // Hotel search check-in / check-out
    const hSearchCheckin = document.getElementById('hotel-search-checkin');
    const hSearchCheckout = document.getElementById('hotel-search-checkout');
    if (hSearchCheckin) hSearchCheckin.value = formatDate(tomorrow);
    if (hSearchCheckout) hSearchCheckout.value = formatDate(nextWeek);

    // Hotel booking form check-in / check-out
    const hBookCheckin = document.getElementById('h-checkin');
    const hBookCheckout = document.getElementById('h-checkout');
    if (hBookCheckin) hBookCheckin.value = formatDate(tomorrow);
    if (hBookCheckout) hBookCheckout.value = formatDate(nextWeek);

    // Agency booking date
    const aBookDate = document.getElementById('a-date');
    if (aBookDate) aBookDate.value = formatDate(tomorrow);
  }
  // --- AUTHENTICATION METHODS ---
  updateNavbarAuth() {
    const authContainer = document.getElementById('nav-auth-container');
    const dashboardLink = document.getElementById('nav-dashboard');
    const adminLinkLi = document.getElementById('nav-admin-li');
    if (!authContainer) return;

    const homeLink = document.getElementById('nav-home');
    const flightsLink = document.getElementById('nav-flights');
    const hotelsLink = document.getElementById('nav-hotels');
    const agenciesLink = document.getElementById('nav-agencies');

    const setLinksDisplay = (displayVal) => {
      if (homeLink && homeLink.parentElement) homeLink.parentElement.style.display = displayVal;
      if (flightsLink && flightsLink.parentElement) flightsLink.parentElement.style.display = displayVal;
      if (hotelsLink && hotelsLink.parentElement) hotelsLink.parentElement.style.display = displayVal;
      if (agenciesLink && agenciesLink.parentElement) agenciesLink.parentElement.style.display = displayVal;
    };

    if (this.currentUser) {
      authContainer.innerHTML = `
        <div class="user-profile-menu">
          <div class="profile-name-tag">
            <span style="font-size: 1rem;">👤</span>
            <span>${this.currentUser.name}</span>
          </div>
          <button class="btn-secondary" style="padding: 0.5rem 1rem; font-size: 0.85rem;" onclick="app.handleLogout()">Sign Out</button>
        </div>
      `;
      if (this.currentUser.role === 'admin') {
        setLinksDisplay('none');
        if (dashboardLink && dashboardLink.parentElement) dashboardLink.parentElement.style.display = 'none';
        if (adminLinkLi) adminLinkLi.style.display = 'inline-block';
      } else {
        setLinksDisplay('inline-block');
        if (dashboardLink && dashboardLink.parentElement) dashboardLink.parentElement.style.display = 'inline-block';
        if (adminLinkLi) adminLinkLi.style.display = 'none';
      }
    } else {
      authContainer.innerHTML = `
        <button class="btn-primary" style="background: linear-gradient(135deg, var(--primary), var(--primary-hover));" onclick="app.openAuthModal()">
          <span>Sign In</span>
        </button>
      `;
      setLinksDisplay('inline-block');
      if (dashboardLink && dashboardLink.parentElement) dashboardLink.parentElement.style.display = 'none';
      if (adminLinkLi) adminLinkLi.style.display = 'none';
    }
  }

  openAuthModal() {
    this.setAuthTab('login');
    this.openModal('auth-modal');
  }

  setAuthTab(tab) {
    const loginTabBtn = document.getElementById('auth-tab-login');
    const registerTabBtn = document.getElementById('auth-tab-register');
    const loginForm = document.getElementById('auth-form-login');
    const registerForm = document.getElementById('auth-form-register');
    const modalTitle = document.getElementById('auth-modal-title');

    if (tab === 'login') {
      loginTabBtn.classList.add('active');
      registerTabBtn.classList.remove('active');
      loginForm.classList.add('active');
      registerForm.classList.remove('active');
      modalTitle.textContent = 'Sign In to G&D Travels';
    } else {
      loginTabBtn.classList.remove('active');
      registerTabBtn.classList.add('active');
      loginForm.classList.remove('active');
      registerForm.classList.add('active');
      modalTitle.textContent = 'Create Exclusive Account';
    }
  }

  async handleLoginSubmit() {
    const identifier = document.getElementById('l-identifier').value.trim();
    const password = document.getElementById('l-password').value;

    if (!identifier || !password) {
      this.showToast('Please fill out all fields.', 'warning');
      return;
    }

    // MongoDB query simulation
    const user = await this.db.users.findOne({
      $or: [
        { email: identifier },
        { mobile: identifier }
      ],
      password: password
    });

    if (user) {
      this.currentUser = user;
      localStorage.setItem('gd_travels_current_user', JSON.stringify(user));
      this.updateNavbarAuth();
      this.closeModal('auth-modal');
      this.showToast(`Welcome back, ${user.name}!`);

      // Clear forms
      document.getElementById('login-form').reset();

      // Check if logged in user is admin, otherwise check pending booking flow
      if (user.role === 'admin') {
        this.navigateTo('admin');
      } else if (this.pendingBookingAction) {
        const action = this.pendingBookingAction;
        this.pendingBookingAction = null;
        if (action.type === 'flight') {
          this.openFlightBooking(action.id);
        } else if (action.type === 'hotel') {
          this.openHotelBooking(action.id, action.meta);
        } else if (action.type === 'agency') {
          this.openAgencyBooking(action.id);
        }
      } else {
        this.renderDashboard();
      }
    } else {
      this.showToast('Invalid email/mobile or password. Please try again.', 'error');
    }
  }

  async handleRegisterSubmit() {
    const name = document.getElementById('r-name').value.trim();
    const email = document.getElementById('r-email').value.trim();
    const mobile = document.getElementById('r-mobile').value.trim();
    const address = document.getElementById('r-address').value.trim();
    const password = document.getElementById('r-password').value;

    if (!name || !email || !mobile || !address || !password) {
      this.showToast('Please complete all registration fields.', 'warning');
      return;
    }

    // Check duplicate using MongoDB query simulation
    const emailExists = await this.db.users.findOne({ email: email });
    if (emailExists) {
      this.showToast('An account with this email address already exists.', 'error');
      return;
    }
    const mobileExists = await this.db.users.findOne({ mobile: mobile });
    if (mobileExists) {
      this.showToast('An account with this mobile number already exists.', 'error');
      return;
    }

    const newUser = { name, email, mobile, address, password };
    await this.db.users.insertOne(newUser);

    this.currentUser = newUser;
    localStorage.setItem('gd_travels_current_user', JSON.stringify(newUser));

    this.updateNavbarAuth();
    this.closeModal('auth-modal');
    this.showToast(`Account created! Welcome to G&D Travels, ${name}!`);

    // Clear forms
    document.getElementById('register-form').reset();

    // Check pending actions
    if (this.pendingBookingAction) {
      const action = this.pendingBookingAction;
      this.pendingBookingAction = null;
      if (action.type === 'flight') {
        this.openFlightBooking(action.id);
      } else if (action.type === 'hotel') {
        this.openHotelBooking(action.id, action.meta);
      } else if (action.type === 'agency') {
        this.openAgencyBooking(action.id);
      }
    } else {
      this.renderDashboard();
    }
  }

  handleLogout() {
    this.currentUser = null;
    localStorage.removeItem('gd_travels_current_user');
    this.updateNavbarAuth();
    this.showToast('Signed out successfully.');
    this.navigateTo('home');
    this.openAuthModal();
  }
}

// Instantiate and initialize on DOM content loaded
let app;
window.addEventListener('DOMContentLoaded', () => {
  app = new GDTravelsApp();
  app.init();
});
