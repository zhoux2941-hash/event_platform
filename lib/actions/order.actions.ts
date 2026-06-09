"use server"

import Stripe from 'stripe';
import { CheckoutOrderParams, CreateOrderParams, GetOrdersByEventParams, GetOrdersByUserParams } from "@/types"
import { redirect } from 'next/navigation';
import { handleError } from '../utils';
import { connectToDatabase } from '../database';
import Order from '../database/models/order.model';
import {ObjectId} from 'mongodb';

export const checkoutOrder = async (order: CheckoutOrderParams) => {
  const stripe = new Stripe(process.env.STRIPE_SECRET_KEY!);

  const price = order.isFree ? 0 : Number(order.price) * 100;

  try {
    const session = await stripe.checkout.sessions.create({
      line_items: [
        {
          price_data: {
            currency: 'usd',
            unit_amount: price,
            product_data: {
              name: order.eventTitle
            }
          },
          quantity: 1
        },
      ],
      metadata: {
        eventId: order.eventId,
        buyerId: order.buyerId,
      },
      mode: 'payment',
      success_url: `${process.env.NEXT_PUBLIC_SERVER_URL}/profile`,
      cancel_url: `${process.env.NEXT_PUBLIC_SERVER_URL}/`,
    });

    redirect(session.url!)
  } catch (error) {
    throw error;
  }
}

export const createOrder = async (order: CreateOrderParams) => {
  try {
    await connectToDatabase();

    // Idempotency: if an order with this stripeId already exists (e.g. Stripe
    // webhook retry), return the existing record instead of creating a duplicate.
    const existingOrder = await Order.findOne({ stripeId: order.stripeId });
    if (existingOrder) {
      return JSON.parse(JSON.stringify(existingOrder));
    }

    const newOrder = await Order.create({
      ...order,
      event: order.eventId,
      buyer: order.buyerId,
    });

    return JSON.parse(JSON.stringify(newOrder));
  } catch (error) {
    handleError(error);
  }
}

// GET ORDERS BY EVENT
export async function getOrdersByEvent({ searchString, eventId }: GetOrdersByEventParams) {
  try {
    await connectToDatabase()

    if (!eventId) throw new Error('Event ID is required')
    const eventObjectId = new ObjectId(eventId)

    const orders = await Order.aggregate([
      {
        $lookup: {
          from: 'users',
          localField: 'buyer',
          foreignField: '_id',
          as: 'buyer',
        },
      },
      {
        $unwind: '$buyer',
      },
      {
        $lookup: {
          from: 'events',
          localField: 'event',
          foreignField: '_id',
          as: 'event',
        },
      },
      {
        $unwind: '$event',
      },
      {
        $project: {
          _id: 1,
          totalAmount: 1,
          createdAt: 1,
          eventTitle: '$event.title',
          eventId: '$event._id',
          buyer: {
            $concat: ['$buyer.firstName', ' ', '$buyer.lastName'],
          },
        },
      },
      {
        $match: {
          $and: [{ eventId: eventObjectId }, { buyer: { $regex: RegExp(searchString, 'i') } }],
        },
      },
    ])

    return JSON.parse(JSON.stringify(orders))
  } catch (error) {
    handleError(error)
  }
}

// GET ORDERS BY USER
export async function getOrdersByUser({ userId, limit = 3, page }: GetOrdersByUserParams) {
  try {
    await connectToDatabase()

    if (!userId) return { data: [], totalPages: 0 }

    const skipAmount = (Number(page) - 1) * limit

    // Use an aggregation pipeline so that:
    //  1. Duplicate orders for the same event are collapsed ($group on event).
    //  2. The total count and the paged slice come from the *same* dataset ($facet),
    //     which keeps totalPages perfectly in sync with the returned rows.
    //  3. Event + organiser are populated via $lookup (no separate populate call).
    const pipeline: any[] = [
      { $match: { buyer: new ObjectId(userId) } },
      {
        $group: {
          _id: '$event',
          orderId: { $first: '$_id' },
          createdAt: { $max: '$createdAt' },
        },
      },
      { $sort: { createdAt: -1 } },
      {
        $facet: {
          data: [
            { $skip: skipAmount },
            { $limit: limit },
            {
              $lookup: {
                from: 'events',
                localField: '_id',
                foreignField: '_id',
                as: 'event',
              },
            },
            { $unwind: '$event' },
            {
              $lookup: {
                from: 'users',
                localField: 'event.organizer',
                foreignField: '_id',
                as: 'event.organizer',
              },
            },
            {
              $addFields: {
                'event.organizer': { $arrayElemAt: ['$event.organizer', 0] },
              },
            },
          ],
          totalCount: [{ $count: 'count' }],
        },
      },
    ]

    const [result] = await Order.aggregate(pipeline)

    const orders = result?.data || []
    const ordersCount = result?.totalCount?.[0]?.count || 0

    return {
      data: JSON.parse(JSON.stringify(orders.map((o: any) => o.event))),
      totalPages: Math.ceil(ordersCount / limit),
    }
  } catch (error) {
    handleError(error)
  }
}
