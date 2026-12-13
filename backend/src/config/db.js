// Connects Mongoose (our MongoDB library) to the database.

import mongoose from 'mongoose';

export async function connectDb(uri) {
  mongoose.set('strictQuery', true); // ignore filter fields that aren't in the schema
  await mongoose.connect(uri, { family: 4 }); // family: 4 → use IPv4 for "localhost" on Windows
  console.log(`✅ MongoDB connected (${mongoose.connection.name})`);
}

export async function disconnectDb() {
  await mongoose.disconnect();
}
