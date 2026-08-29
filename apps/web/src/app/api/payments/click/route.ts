import { NextResponse } from 'next/server';
import { db } from '@smartinfo/db';
import crypto from 'crypto';

const CLICK_SECRET_KEY = process.env.CLICK_SECRET_KEY || 'test_secret';

export async function POST(request: Request) {
  try {
    const formData = await request.formData();
    const click_trans_id = formData.get('click_trans_id') as string;
    const service_id = formData.get('service_id') as string;
    const click_paydoc_id = formData.get('click_paydoc_id') as string;
    const merchant_trans_id = formData.get('merchant_trans_id') as string;
    const amount = formData.get('amount') as string;
    const action = formData.get('action') as string;
    const error = formData.get('error') as string;
    const error_note = formData.get('error_note') as string;
    const sign_time = formData.get('sign_time') as string;
    const sign_string = formData.get('sign_string') as string;

    const projectId = merchant_trans_id;

    // Verify signature (fixed-length digest comparison — timingSafeEqual
    // throws on mismatched buffer lengths, so guard that first since
    // sign_string is attacker-controlled input).
    const checkString = `${click_trans_id}${service_id}${CLICK_SECRET_KEY}${merchant_trans_id}${amount}${action}${sign_time}`;
    const hash = crypto.createHash('md5').update(checkString).digest();
    const provided = Buffer.from(String(sign_string || ''), 'hex');

    if (hash.length !== provided.length || !crypto.timingSafeEqual(hash, provided)) {
      return NextResponse.json({ error: -1, error_note: 'SIGN CHECK FAILED' });
    }

    if (error && error !== '0') {
      return NextResponse.json({ error: -9, error_note: 'ACTION NOT FOUND' });
    }

    const project = await db.project.findUnique({ where: { id: projectId } });
    if (!project) {
      return NextResponse.json({ error: -5, error_note: 'USER DOES NOT EXIST' });
    }

    if (parseFloat(amount) !== project.amount) {
      return NextResponse.json({ error: -2, error_note: 'INCORRECT PARAMETER AMOUNT' });
    }

    if (action === '0') {
      // Prepare
      let payment = await db.payment.findUnique({ where: { providerTransactionId: click_trans_id } });
      if (payment && payment.status === 'Tugallangan') {
        return NextResponse.json({ error: -4, error_note: 'ALREADY PAID' });
      }

      if (payment && payment.status === 'Qaytarilgan') {
        return NextResponse.json({ error: -9, error_note: 'TRANSACTION CANCELLED' });
      }

      if (!payment) {
        payment = await db.payment.create({
          data: {
            userId: project.userId,
            projectId: project.id,
            provider: 'CLICK',
            amount: project.amount,
            description: `Click to'lov: Loyiha ${project.id}`,
            status: 'Kutilmoqda',
            providerTransactionId: click_trans_id
          }
        });
      }

      return NextResponse.json({
        click_trans_id,
        merchant_trans_id,
        merchant_prepare_id: payment.id,
        error: 0,
        error_note: 'Success'
      });
    }

    if (action === '1') {
      // Complete
      const payment = await db.payment.findUnique({ where: { providerTransactionId: click_trans_id } });
      if (!payment) {
        return NextResponse.json({ error: -6, error_note: 'TRANSACTION DOES NOT EXIST' });
      }

      if (payment.status === 'Tugallangan') {
        return NextResponse.json({ error: -4, error_note: 'ALREADY PAID' });
      }

      if (payment.status === 'Qaytarilgan') {
        return NextResponse.json({ error: -9, error_note: 'TRANSACTION CANCELLED' });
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

      return NextResponse.json({
        click_trans_id,
        merchant_trans_id,
        merchant_confirm_id: payment.id,
        error: 0,
        error_note: 'Success'
      });
    }

    return NextResponse.json({ error: -3, error_note: 'ACTION NOT FOUND' });

  } catch (err) {
    return NextResponse.json({ error: -8, error_note: 'Error in request from click' });
  }
}
