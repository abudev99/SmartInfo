import { NextResponse } from 'next/server';
import { db } from '@smartinfo/db';
import crypto from 'crypto';

const PAYME_MERCHANT_KEY = process.env.PAYME_MERCHANT_KEY || 'test_key';

function checkAuth(request: Request) {
  const authHeader = request.headers.get('authorization');
  if (!authHeader || !authHeader.startsWith('Basic ')) return false;
  const token = authHeader.split(' ')[1];
  const decoded = Buffer.from(token, 'base64').toString('utf-8');
  // Payme sends "Paycom:KEY". Compare as fixed-length digests so response
  // timing can't be used to brute-force the merchant key byte by byte.
  const expected = crypto.createHash('sha256').update(`Paycom:${PAYME_MERCHANT_KEY}`).digest();
  const actual = crypto.createHash('sha256').update(decoded).digest();
  return crypto.timingSafeEqual(expected, actual);
}

export async function POST(request: Request) {
  if (!checkAuth(request)) {
    return NextResponse.json({
      error: { code: -32504, message: { ru: 'Недостаточно привилегий', uz: 'Ruxsat yo\'q', en: 'Not enough privileges' } }
    });
  }

  const body = await request.json().catch(() => ({}));
  const { method, params, id } = body;

  try {
    switch (method) {
      case 'CheckPerformTransaction': {
        // params: amount, account: { project_id }
        const projectId = params.account?.project_id;
        if (!projectId) {
          return NextResponse.json({ id, error: { code: -31050, message: { ru: 'Неверный счет', uz: 'Noto\'g\'ri hisob', en: 'Invalid account' } } });
        }
        const project = await db.project.findUnique({ where: { id: projectId } });
        if (!project) {
          return NextResponse.json({ id, error: { code: -31050, message: { ru: 'Неверный счет', uz: 'Noto\'g\'ri hisob', en: 'Invalid account' } } });
        }
        // amount in tiyin
        if (params.amount !== project.amount * 100) {
          return NextResponse.json({ id, error: { code: -31001, message: { ru: 'Неверная сумма', uz: 'Noto\'g\'ri summa', en: 'Invalid amount' } } });
        }
        return NextResponse.json({ result: { allow: true }, id });
      }

      case 'CreateTransaction': {
        const { id: txId, time, amount, account } = params;
        const projectId = account?.project_id;

        const project = await db.project.findUnique({ where: { id: projectId } });
        if (!project) {
          return NextResponse.json({ id, error: { code: -31050, message: { ru: 'Неверный счет', uz: 'Noto\'g\'ri hisob', en: 'Invalid account' } } });
        }
        if (amount !== project.amount * 100) {
          return NextResponse.json({ id, error: { code: -31001, message: { ru: 'Неверная сумма', uz: 'Noto\'g\'ri summa', en: 'Invalid amount' } } });
        }

        let payment = await db.payment.findUnique({ where: { providerTransactionId: txId } });
        if (payment) {
          if (payment.status !== 'Kutilmoqda') {
            return NextResponse.json({ id, error: { code: -31008, message: { ru: 'Невозможно выполнить операцию', uz: 'Amalni bajarib bo\'lmaydi', en: 'Cannot perform operation' } } });
          }
          return NextResponse.json({ result: { create_time: payment.createdAt.getTime(), transaction: payment.id, state: 1 }, id });
        }

        payment = await db.payment.create({
          data: {
            userId: project.userId,
            projectId: project.id,
            provider: 'PAYME',
            amount: project.amount,
            description: `Payme to'lov: Loyiha ${project.id}`,
            status: 'Kutilmoqda',
            providerTransactionId: txId
          }
        });

        return NextResponse.json({ result: { create_time: payment.createdAt.getTime(), transaction: payment.id, state: 1 }, id });
      }

      case 'PerformTransaction': {
        const { id: txId } = params;
        const payment = await db.payment.findUnique({ where: { providerTransactionId: txId } });
        
        if (!payment) {
          return NextResponse.json({ id, error: { code: -31003, message: { ru: 'Транзакция не найдена', uz: 'Tranzaksiya topilmadi', en: 'Transaction not found' } } });
        }
        if (payment.status === 'Tugallangan') {
          return NextResponse.json({ result: { transaction: payment.id, perform_time: payment.createdAt.getTime(), state: 2 }, id });
        }
        if (payment.status === 'Qaytarilgan') {
          return NextResponse.json({ id, error: { code: -31008, message: { ru: 'Невозможно выполнить операцию', uz: 'Amalni bajarib bo\'lmaydi', en: 'Cannot perform operation' } } });
        }

        await db.$transaction([
          db.payment.update({
            where: { id: payment.id },
            data: { status: 'Tugallangan' }
          }),
          db.project.update({
            where: { id: payment.projectId },
            data: { 
              paidAt: new Date(), 
              editableUntil: new Date(Date.now() + 24 * 60 * 60 * 1000),
              status: 'Jarayonda'
            }
          })
        ]);

        return NextResponse.json({ result: { transaction: payment.id, perform_time: Date.now(), state: 2 }, id });
      }

      case 'CancelTransaction': {
        const { id: txId } = params;
        const payment = await db.payment.findUnique({ where: { providerTransactionId: txId } });
        
        if (!payment) {
          return NextResponse.json({ id, error: { code: -31003, message: { ru: 'Транзакция не найдена', uz: 'Tranzaksiya topilmadi', en: 'Transaction not found' } } });
        }
        
        if (payment.status === 'Qaytarilgan') {
          return NextResponse.json({ result: { transaction: payment.id, cancel_time: Date.now(), state: -1 }, id });
        }

        await db.payment.update({
          where: { id: payment.id },
          data: { status: 'Qaytarilgan' }
        });

        // Project rollback logic can be added here if needed, but per prompt only handle state transition
        
        const state = payment.status === 'Tugallangan' ? -2 : -1;
        return NextResponse.json({ result: { transaction: payment.id, cancel_time: Date.now(), state }, id });
      }

      case 'CheckTransaction': {
        const { id: txId } = params;
        const payment = await db.payment.findUnique({ where: { providerTransactionId: txId } });
        
        if (!payment) {
          return NextResponse.json({ id, error: { code: -31003, message: { ru: 'Транзакция не найдена', uz: 'Tranzaksiya topilmadi', en: 'Transaction not found' } } });
        }

        let state = 1;
        if (payment.status === 'Tugallangan') state = 2;
        if (payment.status === 'Qaytarilgan') state = -1;

        return NextResponse.json({ result: { create_time: payment.createdAt.getTime(), perform_time: payment.status === 'Tugallangan' ? payment.createdAt.getTime() : 0, cancel_time: payment.status === 'Qaytarilgan' ? payment.createdAt.getTime() : 0, transaction: payment.id, state, reason: null }, id });
      }

      default:
        return NextResponse.json({ id, error: { code: -32601, message: 'Method not found' } });
    }
  } catch (err) {
    return NextResponse.json({ id, error: { code: -32400, message: 'System error' } });
  }
}
