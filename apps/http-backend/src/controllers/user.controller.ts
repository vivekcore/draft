import { NextFunction, Request, Response } from "express";
import { catchAsync } from "../utils/AsyncApi.js";
import { userServices } from "../services/auth.services.js";

export const userController = {
  GuestSession: catchAsync(
    async (req: Request, res: Response) => {
      const response = await userServices.CreateGuestSession(req.body);
      res.status(201).json({
        status: "success",
        message: "Guest session created",
        data: response,
      });
    },
  ),
  SignupUser: catchAsync(
    async (req: Request, res: Response, next: NextFunction) => {
      const data = req.body;
      const response = await userServices.SignupUser(data);

      res.status(200).json({
        status: "success",
        message: "user created successfully",
        data: response,
      });
    },
  ),
  LoginUser: catchAsync(
    async (req: Request, res: Response, next: NextFunction) => {
      const data = req.body;
      const response = await userServices.LoginUser(data);

      res.status(200).json({
        status: "success",
        message: "Account Created",
        data: response,
      });
    },
  ),
 
  DeleteUser: catchAsync(
    async (req: Request, res: Response, next: NextFunction) => {
      const userId = req.userId;
      const response = await userServices.DeleteUser(userId);

      res.status(200).json({
        status: "success",
        message: "Account Deleted",
        data: response,
      });
    },
  ),
};
