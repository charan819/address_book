// Fills the database with a demo account and sample contacts so there's something to play with.
//
//   npm run seed
//
// It only resets the DEMO user's data. Other accounts are left alone.
//   Login:  demo@example.com  /  demo12345

import bcrypt from 'bcryptjs';
import { env } from '../src/config/env.js';
import { connectDb, disconnectDb } from '../src/config/db.js';
import { User } from '../src/models/User.js';
import { Contact } from '../src/models/Contact.js';
import { Tag } from '../src/models/Tag.js';
import { RefreshToken } from '../src/models/RefreshToken.js';

const DEMO = {
  name: 'Demo User',
  email: 'demo@example.com',
  password: 'demo12345',
};

const TAGS = [
  { name: 'Family', color: '#e53935' },
  { name: 'Friends', color: '#43a047' },
  { name: 'Work', color: '#1e88e5' },
  { name: 'Gym', color: '#fb8c00' },
];

// [firstName, lastName, company, jobTitle, city, state, country, tags, favourite]
const PEOPLE = [
  [
    'Aarav',
    'Sharma',
    'Infosys',
    'Software Engineer',
    'Bengaluru',
    'Karnataka',
    'India',
    ['Work'],
    true,
  ],
  ['Ananya', 'Reddy', '', '', 'Hyderabad', 'Telangana', 'India', ['Family'], true],
  ['Rohan', 'Mehta', 'TCS', 'Project Manager', 'Mumbai', 'Maharashtra', 'India', ['Work']],
  ['Priya', 'Nair', '', '', 'Kochi', 'Kerala', 'India', ['Friends']],
  ['Vikram', 'Singh', 'Gold’s Gym', 'Trainer', 'Delhi', 'Delhi', 'India', ['Gym']],
  ['Sneha', 'Iyer', 'Zoho', 'Designer', 'Chennai', 'Tamil Nadu', 'India', ['Work', 'Friends']],
  ['Karthik', 'Rao', '', '', 'Hyderabad', 'Telangana', 'India', ['Family']],
  ['Divya', 'Kapoor', 'Flipkart', 'Data Analyst', 'Bengaluru', 'Karnataka', 'India', ['Work']],
  ['Arjun', 'Patel', '', '', 'Ahmedabad', 'Gujarat', 'India', ['Friends'], true],
  ['Lakshmi', 'Venkat', '', '', 'Vijayawada', 'Andhra Pradesh', 'India', ['Family']],
  ['Emma', 'Johnson', 'Google', 'Recruiter', 'London', '', 'United Kingdom', ['Work']],
  ['Liam', 'Brown', '', '', 'Toronto', 'Ontario', 'Canada', ['Friends']],
  ['Sofia', 'Garcia', 'Spotify', 'Product Owner', 'Madrid', '', 'Spain', []],
  ['Noah', 'Williams', '', '', 'Austin', 'Texas', 'USA', ['Gym']],
  ['Meera', 'Krishnan', 'Freshworks', 'QA Lead', 'Chennai', 'Tamil Nadu', 'India', ['Work']],
  ['Siddharth', 'Joshi', '', '', 'Pune', 'Maharashtra', 'India', ['Friends']],
  ['Fatima', 'Khan', 'Wipro', 'HR Manager', 'Hyderabad', 'Telangana', 'India', ['Work']],
  ['Rahul', 'Verma', '', '', 'Jaipur', 'Rajasthan', 'India', []],
  ['Isha', 'Gupta', '', '', 'Kolkata', 'West Bengal', 'India', ['Family', 'Friends']],
  ['Daniel', 'Lee', 'Samsung', 'Engineer', 'Seoul', '', 'South Korea', ['Work']],
  ['Kavya', 'Menon', '', '', 'Thiruvananthapuram', 'Kerala', 'India', ['Gym']],
  [
    'Aditya',
    'Kulkarni',
    'Swiggy',
    'Backend Developer',
    'Bengaluru',
    'Karnataka',
    'India',
    ['Work'],
  ],
  ['Neha', 'Bose', '', '', 'Kolkata', 'West Bengal', 'India', []],
  ['Omar', 'Hassan', '', '', 'Dubai', '', 'UAE', ['Friends']],
];

const pick = (list, i) => list[i % list.length];
const digits = (i, n) => String(9876500000 + i * 7919).slice(0, n);

function birthdayFor(i) {
  // Spread birthdays out; make a few fall in the next couple of weeks for the widget.
  const today = new Date();
  const year = 1980 + ((i * 3) % 25);
  if (i % 6 === 0) {
    return new Date(Date.UTC(year, today.getUTCMonth(), today.getUTCDate() + (i % 14)));
  }
  if (i % 4 === 3) return null;
  return new Date(Date.UTC(year, (i * 5) % 12, 1 + ((i * 7) % 28)));
}

async function seed() {
  await connectDb(env.MONGODB_URI);

  // Reset the demo user and everything they own.
  const existing = await User.findOne({ email: DEMO.email });
  if (existing) {
    await Promise.all([
      Contact.deleteMany({ owner: existing._id }),
      Tag.deleteMany({ owner: existing._id }),
      RefreshToken.deleteMany({ user: existing._id }),
      existing.deleteOne(),
    ]);
  }

  const user = await User.create({
    name: DEMO.name,
    email: DEMO.email,
    passwordHash: await bcrypt.hash(DEMO.password, 12),
  });

  const tags = await Tag.insertMany(TAGS.map((t) => ({ ...t, owner: user._id })));
  const tagId = Object.fromEntries(tags.map((t) => [t.name, t._id]));

  const contacts = PEOPLE.map(
    ([firstName, lastName, company, jobTitle, city, state, country, tagNames, favourite], i) => {
      const indian = country === 'India';
      return {
        owner: user._id,
        firstName,
        lastName,
        company,
        jobTitle,
        birthday: birthdayFor(i),
        notes: i % 5 === 0 ? 'Met at the 2024 tech meetup.' : '',
        phones: [
          {
            label: 'mobile',
            number: indian
              ? `+91 ${digits(i, 5)} ${digits(i + 1, 5)}`
              : `+1 555 01${String(i).padStart(2, '0')}`,
            isPrimary: true,
          },
          ...(i % 3 === 0
            ? [
                {
                  label: 'home',
                  number: `040 ${digits(i + 2, 8)}`,
                  isPrimary: false,
                },
              ]
            : []),
        ],
        emails: [
          {
            label: 'personal',
            email: `${firstName}.${lastName}@example.com`.toLowerCase(),
            isPrimary: true,
          },
          ...(company
            ? [
                {
                  label: 'work',
                  email: `${firstName.toLowerCase()}@${company.toLowerCase().replace(/[^a-z]/g, '')}.example`,
                  isPrimary: false,
                },
              ]
            : []),
        ],
        addresses: [
          {
            label: 'home',
            line1: `${10 + i * 3}, ${pick(['MG Road', 'Park Street', 'Main Street', 'Lake View Road', 'Station Road'], i)}`,
            city,
            state,
            postalCode: indian ? String(500001 + i * 1013).slice(0, 6) : String(10001 + i * 37),
            country,
            isPrimary: true,
          },
        ],
        tags: tagNames.map((n) => tagId[n]),
        isFavorite: Boolean(favourite),
      };
    },
  );

  await Contact.insertMany(contacts);

  // One contact in the trash, to show the Trash page.
  await Contact.create({
    owner: user._id,
    firstName: 'Old',
    lastName: 'Colleague',
    company: 'Previous Job Ltd',
    deletedAt: new Date(),
  });

  console.log(`🌱 Seeded ${contacts.length} contacts and ${tags.length} tags.`);
  console.log(`   Log in with  ${DEMO.email}  /  ${DEMO.password}`);
  await disconnectDb();
}

seed().catch(async (err) => {
  console.error('❌ Seeding failed:', err.message);
  await disconnectDb();
  process.exit(1);
});
