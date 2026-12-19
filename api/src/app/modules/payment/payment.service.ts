import httpStatus from "http-status";
import ApiError from "../../errors/apiError";
import prisma from "../../../shared/prisma";
import { assertOwnerOrStaff } from "../../../shared/access";
import config from "../../../config";

export const stripe = require("stripe")(config.stripe.secretKey);

interface IProps {
  description?: string;
  images?: string;
  name?: string;
  price: number;
}

const createPayment = async (user: any, data: IProps & { serviceId?: string }): Promise<any> => {
  const { email } = user;
  // never trust a price sent by the browser: charge the invoice of this repair
  if (!data?.serviceId) throw new ApiError(httpStatus.BAD_REQUEST, "serviceId is required");
  const order = await prisma.order.findFirst({
    where: { serviceId: data.serviceId },
    orderBy: { createdAt: "desc" },
    include: { service: { select: { userId: true } } },
  });
  if (!order) throw new ApiError(httpStatus.NOT_FOUND, "Invoice not found");
  assertOwnerOrStaff(user, order.service.userId);
  if (order.isPaid) throw new ApiError(httpStatus.CONFLICT, "Invoice already paid");
  if (!order.totalAmount || order.totalAmount <= 0) throw new ApiError(httpStatus.BAD_REQUEST, "Invoice has no amount");

  const product = await stripe.products.create({
    name: data.name,
    description: data.description,
    ...(data.images && { images: [data.images] }),
  });

  const priceObject = await stripe.prices.create({
    unit_amount: Math.round(order.totalAmount * 100),
    currency: "usd",
    product: product.id,
  });
  const SuccessURL =
    process.env.NODE_ENV === "development"
      ? `http://localhost:3000/payment/success?session_id={CHECKOUT_SESSION_ID}`
      : `https://fix-my-phone-ujjalzaman.vercel.app/payment/success?session_id={CHECKOUT_SESSION_ID}`;

  const ErrorURL =
    process.env.NODE_ENV === "development"
      ? `http://localhost:3000/payment/error?session_id={CHECKOUT_SESSION_ID}`
      : `https://fix-my-phone-ujjalzaman.vercel.app/payment/error?session_id={CHECKOUT_SESSION_ID}`;

  const result = await stripe.checkout.sessions.create({
    line_items: [
      {
        price: priceObject.id,
        quantity: 1,
      },
    ],
    customer_email: email,
    metadata: { orderId: order.id },
    mode: "payment",
    success_url: SuccessURL,
    cancel_url: ErrorURL,
  });

  return result;
};

const getSuccessPayment = async (data: any): Promise<any> => {
  const { sessionId } = data;
  const session = await stripe.checkout.sessions.retrieve(sessionId);
  return session;
};

export const PaymentService = {
  createPayment,
  getSuccessPayment,
};
