export const generatePaystackRef = () => {
    return {
        reference: `PSK_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
        paymentUrl: "https://paystack/pay/86378"
    };
}
