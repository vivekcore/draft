import { userSignin, userSignup } from "@repo/common/types";
import { prisma } from "@repo/db";
import { ValidationError, ConflictError, UnauthorizedError } from "@repo/db/error";
import Jwt from "jsonwebtoken";
import { JWT_SECRET, SALT_ROUNDS } from "../config.js";
import bcrypt from "bcrypt"
import { randomUUID } from "node:crypto";
import { z } from "zod";
class UserServices {
  async CreateGuestSession(data: unknown) {
    const parsed = z.object({
      name: z.string().trim().min(2).max(24),
    }).safeParse(data);
    if (!parsed.success) {
      throw new ValidationError("Choose a name between 2 and 24 characters", parsed.error);
    }

    const guest = await prisma.user.create({
      data: {
        name: parsed.data.name,
        email: `guest-${randomUUID()}@guest.excalidraw.local`,
        // Guest identities are server-issued and cannot be used as password accounts.
        password: randomUUID(),
      },
    });
    const token = Jwt.sign({ userId: guest.id }, JWT_SECRET, { expiresIn: "30d" });
    return {
      user: { id: guest.id, name: guest.name },
      token,
    };
  }

  async SignupUser(data: any) {
    const parse = userSignup.safeParse(data);
    if (!parse.success) {
      throw new ValidationError("Invalid signup data", parse.error);
    }
    const { name, email, password } = parse.data;
    const existingU = await prisma.user.findFirst({
      where: {
        email,
      },
    });
    if (existingU) {
      throw new ConflictError("User already exists");
    }
    const hashed = await bcrypt.hash(password,SALT_ROUNDS)
    const response = await prisma.user.create({
      data: {
        name,
        email,
        password:hashed
      },
    });
    const payload = { userId: response.id };
    const token = Jwt.sign(payload, JWT_SECRET);
    return {
      user:response,
      token,
    };
  }

  async LoginUser(data: any) {
    const parse = userSignin.safeParse(data);
    if (!parse.success) {
      throw new ValidationError("Invalid signin data", parse.error);
    }
    const { email, password } = parse.data;
    const response = await prisma.user.findFirst({
      where: {
        email,
      },
    });
    if (!response) {
      throw new UnauthorizedError("Invalid email");
    }
    const match = await bcrypt.compare(password, response.password);
    if(!match){
      throw new UnauthorizedError("wrong password");
    }
    const payload = { userId: response.id };
    const token = Jwt.sign(payload, JWT_SECRET);

    return {
      user:response,
      token,
    };
  }
  async DeleteUser(userId: string) {
    const response = await prisma.user.delete({
      where: {
        id: userId,
      },
    });
    return {
      user: response
    };
  }

}

export const userServices = new UserServices();
