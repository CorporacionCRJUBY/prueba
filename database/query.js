// database/query.js
import { promisePool } from '../backend/src/config/database.js';

export const executeQuery = async (query, params = []) => {
  try {
    const [rows] = await promisePool.query(query, params);
    return rows;
  } catch (error) {
    console.error('❌ Error executing query:', error.message);
    console.error('Query:', query);
    console.error('Params:', params);
    throw error;
  }
};

export const executeTransaction = async (queries) => {
  const connection = await promisePool.getConnection();
  try {
    await connection.beginTransaction();
    
    for (const { query, params = [] } of queries) {
      await connection.query(query, params);
    }
    
    await connection.commit();
    return true;
  } catch (error) {
    await connection.rollback();
    console.error('❌ Transaction failed:', error.message);
    throw error;
  } finally {
    connection.release();
  }
};

export default {
  executeQuery,
  executeTransaction
};