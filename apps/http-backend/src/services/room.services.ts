import { prisma } from "@repo/db";
import { randomInt } from "node:crypto";
import { z } from "zod";
import { GenerateSlug } from "../utils/slug.js";
import { ValidationError, NotFoundError, UnauthorizedError } from "@repo/db/error";
class RoomServices {
  async createRoom(userId: string, name: string, initialShapes: any[] = []) {
    const zodSchema = z.object({
      Name: z.string().max(20).min(1),
    });
    const parse = zodSchema.safeParse({ Name: name });
    if (!parse.success) {
      throw new ValidationError("Validation Error", parse.error);
    }
    const { Name } = parse.data;

    // Generate a collision-checked six-digit room code. Keep the Int primary
    // key so old room records and existing API routes remain compatible.
    let data: Awaited<ReturnType<typeof prisma.room.create>> | null = null;
    for (let attempt = 0; attempt < 20 && !data; attempt++) {
      const id = randomInt(100000, 1000000);
      const existing = await prisma.room.findUnique({
        where: { id },
        select: { id: true },
      });
      if (existing) continue;

      try {
        data = await prisma.room.create({
          data: {
            id,
            name: Name,
            slug: (await GenerateSlug()).toString(),
            adminId: userId,
          },
        });
      } catch (error) {
        // A concurrent request can claim the same code after our lookup.
        if ((error as { code?: string }).code !== "P2002") throw error;
      }
    }
    if (!data) {
      throw new Error("Could not allocate a unique room code. Please try again.");
    }

    const shapes = initialShapes
      .filter((shape) => shape && typeof shape.id === "string" && typeof shape.type === "string")
      .slice(0, 1000);
    if (shapes.length) {
      await prisma.shape.createMany({
        data: shapes.map((shape) => ({
          roomId: data.id,
          userId,
          shapeId: shape.id,
          data: shape,
        })),
        skipDuplicates: true,
      });
    }
    return data;
  }
  async updateRoom(userId: string, name: string, roomId: number) {
    const zodSchema = z.object({
      Name: z.string().max(20).min(1),
    });
    const parse = zodSchema.safeParse({ Name: name });
    if (!parse.success) {
      throw new ValidationError("Invalid room name", parse.error);
    }
    const { Name } = parse.data;
    const data = await prisma.room.update({
      where: {
        adminId: userId,
        id: roomId,
      },
      data: {
        name: Name,
      },
    });

    return data;
  }
  async deleteRoom(userId: string, roomId: number) {
    const data = await prisma.room.delete({
      where: {
        id: roomId,
        adminId: userId,
      },
    });
    if (!data) {
      throw new NotFoundError("Room not found");
    }
    return data;
  }
  async myRooms(useId:string){
    const data = await prisma.room.findMany({
      where:{
        adminId:useId
      }
    })
    
    return data
  }
  async getChatByRoomId(userId: string, roomId: number) {
    const data = await prisma.chat.findMany({
      where: {
        roomId,
      },
      orderBy: {
        createdAt: "asc"
      },
      include: {
        user: {
          select: { name: true },
        },
      },
    });

    return data;
  }

  async getRoomBySlug(userId: string, slug: string) {
    const data = await prisma.room.findFirst({
      where: {
        slug
      },
    });
    if (!data) {
      throw new NotFoundError("Room not found");
    }
    return data;
  }
  async getRoomShapes(roomId: number){

    const data = await prisma.shape.findMany({
      where:{
        roomId,
      }
    })
   
    return data
  }
  async endRoom(userId: string, roomId: number) {
    const room = await prisma.room.findFirst({
      where: { id: roomId, adminId: userId },
      include: { shapes: { select: { data: true } } },
    });
    if (!room) throw new UnauthorizedError("Only the room owner can end collaboration");

    const shapes = room.shapes.map((shape) => shape.data);
    await prisma.$transaction(async (transaction) => {
      await transaction.chat.deleteMany({ where: { roomId } });
      await transaction.shape.deleteMany({ where: { roomId } });
      await transaction.room.delete({ where: { id: roomId } });
    });

    return { shapes };
  }

  async getRoomById(roomId:number){
  const data =  await prisma.room.findFirst({
      where:{id:roomId}
    })
    return data;
  }
 
}

export const roomServices = new RoomServices();
