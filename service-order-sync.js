
import { supabase } from './supabase-client.js';

const notice = document.createElement('div');
notice.className = 'notice';
notice.style.cssText = 'max-width:900px;margin:16px auto;padding:12px 16px;border-radius:12px;';
notice.hidden = true;

const anchor = document.querySelector('main') || document.body;
anchor.prepend(notice);

function show(text, type = 'info') {
  notice.textContent = text;
  notice.className = `notice ${type}`;
  notice.hidden = false;
}

async function saveServiceOrder() {
  const existingTracking = localStorage.getItem('amds-service-tracking-number');

  if (existingTracking) {
    show(`Your order is saved. Tracking number: ${existingTracking}`, 'success');
    return existingTracking;
  }

  const { data: { user }, error: authError } = await supabase.auth.getUser();



  const { data: sessionData } = await supabase.auth.getSession();

console.log('SERVICE ORDER AUTH CHECK', {
    user_id_sent_to_database: user?.id,
    session_user_id: sessionData?.session?.user?.id,
    access_token_exists: !!sessionData?.session?.access_token,
    user_email: user?.email
});
const token = sessionData?.session?.access_token;

let jwtInfo = {};

if (token) {
    try {
        jwtInfo = JSON.parse(
            atob(token.split('.')[1])
        );
    } catch (error) {
        console.error('JWT decode failed:', error);
    }
}

console.log('SUPABASE JWT CHECK', {
    role: jwtInfo.role,
    token_user_id: jwtInfo.sub,
    session_user_id: sessionData?.session?.user?.id
});
  if (authError || !user) {
    show('Please sign in to save and track your service order. Redirecting to login…', 'error');

    const next = encodeURIComponent('/finalpay.html');
    setTimeout(() => {
      location.href = `login.html?next=${next}`;
    }, 900);

    return null;
  }

  const value = key => localStorage.getItem(key) || '';

  const customerName = value('customerName').trim();
  const customerEmail = value('customerEmail').trim() || user.email || '';
  const serviceName = value('serviceName').trim();
  const projectTitle = value('projectTitle').trim();

  const price =
    Number(String(value('selectedPrice')).replace(/[^0-9.]/g, '')) || 0;

  if (!customerName || !serviceName || !projectTitle) {
    show('Some required order details are missing. Please return to the order form and complete them.', 'error');
    return null;
  }

  show('Saving your service order…');

  const paid = value('paypalPaymentStatus') === 'COMPLETED';

  const { data, error } = await supabase
    .from('orders')
    .insert({
      user_id: user.id,
      order_type: 'service',
      customer_name: customerName,
      customer_email: customerEmail,
      customer_phone: value('customerWhatsApp') || null,
      customer_country: value('customerCountry') || null,
      service_name: serviceName,
      package_name: value('selectedPackage') || null,
      project_title: projectTitle,
      project_description: value('projectDescription') || null,
      delivery_type: value('selectedDelivery') || null,
      total_amount: price,
      currency: 'LKR',
      payment_status: paid ? 'paid' : 'unpaid',
      payment_method: paid ? 'paypal' : null,
      payment_reference: paid ? value('paypalOrderID') || null : null
    })
    .select('tracking_number')
    .single();

  if (error) {
    console.error('Service order save failed:', error);
    show(`Could not save your order: ${error.message}`, 'error');
    throw error;
  }

  localStorage.setItem('amds-service-tracking-number', data.tracking_number);

  show(`Your service order has been saved. Tracking number: ${data.tracking_number}`, 'success');

  return data.tracking_number;
}

// finalpay.js will call this only when Go to Chat is clicked.
window.amdsSaveServiceOrder = saveServiceOrder;

// If PayPal is completed before the order is saved,
// its details remain in localStorage and are included when saving.
window.amdsUpdatePayment = async ({ orderID } = {}) => {
  const tracking = localStorage.getItem('amds-service-tracking-number');

  if (!tracking) {
    return;
  }

  const { error } = await supabase
    .from('orders')
    .update({
      payment_status: 'paid',
      payment_method: 'paypal',
      payment_reference: orderID || localStorage.getItem('paypalOrderID') || null
    })
    .eq('tracking_number', tracking);

  if (error) throw error;

  show(`Payment updated. Tracking number: ${tracking}`, 'success');
};




window.amdsSendServiceOrderEmail = async () => {
    const trackingNumber = localStorage.getItem(
        'amds-service-tracking-number'
    );

    if (!trackingNumber) {
        throw new Error('Service order tracking number not found.');
    }

    const value = key => localStorage.getItem(key) || '';

    const { data: { user }, error: authError } =
        await supabase.auth.getUser();

    if (authError) throw authError;

    const customerEmail =
        value('customerEmail').trim() || user?.email || '';

    const price =
        Number(
            String(value('selectedPrice')).replace(/[^0-9.]/g, '')
        ) || 0;

    const projectDetails = [
        'Project: ' + value('projectTitle'),
        'Description: ' + value('projectDescription'),
        'Delivery: ' + value('selectedDelivery'),
        'Country: ' + value('customerCountry')
    ].join('\n\n');

    const { error } = await supabase.functions.invoke(
        'send-service-order-notification',
        {
            body: {
                trackingNumber,
                customerName: value('customerName'),
                customerEmail,
                customerPhone: value('customerWhatsApp'),
                deliveryAddress: value('customerCountry'),
                customerNote: projectDetails,
                items: [{
                    name:
                        value('serviceName') +
                        ' - ' +
                        value('selectedPackage'),
                    quantity: 1,
                    price
                }],
                totalAmount: price
            }
        }
    );

    if (error) {
        console.error('Service email error:', error);
        throw error;
    }

    console.log('Service order email sent successfully ✓');
};

