
import { afterEach, beforeEach, describe, expect, it } from 'bun:test';
import { resetDB, createDB } from '../helpers';
import { db } from '../db';
import { usersTable } from '../db/schema';
import { type CreateUserInput } from '../schema';
import { createUser } from '../handlers/create_user';
import { eq } from 'drizzle-orm';

// Test inputs for different user roles
const managerInput: CreateUserInput = {
  username: 'test_manager',
  full_name: 'Test Manager',
  role: 'central_manager',
  phone: '+1234567890',
  password: 'password123'
};

const riderInput: CreateUserInput = {
  username: 'test_rider',
  full_name: 'Test Rider',
  role: 'mobile_rider',
  phone: null,
  password: 'rider456'
};

describe('createUser', () => {
  beforeEach(createDB);
  afterEach(resetDB);

  it('should create a central manager user', async () => {
    const result = await createUser(managerInput);

    // Basic field validation
    expect(result.username).toEqual('test_manager');
    expect(result.full_name).toEqual('Test Manager');
    expect(result.role).toEqual('central_manager');
    expect(result.phone).toEqual('+1234567890');
    expect(result.is_active).toBe(true);
    expect(result.id).toBeDefined();
    expect(result.created_at).toBeInstanceOf(Date);
    expect(result.updated_at).toBeInstanceOf(Date);
  });

  it('should create a mobile rider user', async () => {
    const result = await createUser(riderInput);

    // Basic field validation
    expect(result.username).toEqual('test_rider');
    expect(result.full_name).toEqual('Test Rider');
    expect(result.role).toEqual('mobile_rider');
    expect(result.phone).toBeNull();
    expect(result.is_active).toBe(true);
    expect(result.id).toBeDefined();
    expect(result.created_at).toBeInstanceOf(Date);
    expect(result.updated_at).toBeInstanceOf(Date);
  });

  it('should save user to database with hashed password', async () => {
    const result = await createUser(managerInput);

    // Query database to verify user was saved
    const users = await db.select()
      .from(usersTable)
      .where(eq(usersTable.id, result.id))
      .execute();

    expect(users).toHaveLength(1);
    const savedUser = users[0];
    
    expect(savedUser.username).toEqual('test_manager');
    expect(savedUser.full_name).toEqual('Test Manager');
    expect(savedUser.role).toEqual('central_manager');
    expect(savedUser.phone).toEqual('+1234567890');
    expect(savedUser.is_active).toBe(true);
    expect(savedUser.password_hash).toEqual('hashed_password123');
    expect(savedUser.created_at).toBeInstanceOf(Date);
    expect(savedUser.updated_at).toBeInstanceOf(Date);
  });

  it('should handle optional phone field correctly', async () => {
    const inputWithoutPhone: CreateUserInput = {
      username: 'no_phone_user',
      full_name: 'No Phone User',
      role: 'mobile_rider',
      password: 'test123'
    };

    const result = await createUser(inputWithoutPhone);

    expect(result.phone).toBeNull();

    // Verify in database
    const users = await db.select()
      .from(usersTable)
      .where(eq(usersTable.id, result.id))
      .execute();

    expect(users[0].phone).toBeNull();
  });

  it('should enforce unique username constraint', async () => {
    // Create first user
    await createUser(managerInput);

    // Try to create second user with same username
    const duplicateInput: CreateUserInput = {
      ...managerInput,
      full_name: 'Different Name'
    };

    await expect(createUser(duplicateInput)).rejects.toThrow();
  });
});
