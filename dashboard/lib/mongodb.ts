// dashboard/lib/mongodb.ts
// Configuration de la connexion MongoDB pour le dashboard

import mongoose from 'mongoose';

if (!process.env.MONGO_CONNECTION) {
  throw new Error('Veuillez définir la variable d\'environnement MONGO_CONNECTION');
}

const MONGODB_URI = process.env.MONGO_CONNECTION;

interface MongooseCache {
  conn: typeof mongoose | null;
  promise: Promise<typeof mongoose> | null;
}

// Utiliser le cache global pour éviter les reconnexions multiples en développement
declare global {
  var mongoose: MongooseCache | undefined;
}

let cached = global.mongoose;

if (!cached) {
  cached = global.mongoose = { conn: null, promise: null };
}

async function connectDB(): Promise<typeof mongoose> {
  if (cached!.conn) {
    return cached!.conn;
  }

  if (!cached!.promise) {
    const opts = {
      bufferCommands: false,
      maxPoolSize: 10,
      serverSelectionTimeoutMS: 5000,
      socketTimeoutMS: 45000,
      family: 4
    };

    cached!.promise = mongoose.connect(MONGODB_URI, opts).then((mongoose) => {
      console.log('✅ Connexion MongoDB établie (Dashboard)');
      return mongoose;
    }).catch((error) => {
      console.error('❌ Erreur de connexion MongoDB (Dashboard):', error);
      throw error;
    });
  }

  try {
    cached!.conn = await cached!.promise;
  } catch (e) {
    cached!.promise = null;
    throw e;
  }

  return cached!.conn;
}

export { connectDB };
export default connectDB;