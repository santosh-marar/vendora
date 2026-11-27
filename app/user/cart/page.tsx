import CartManager from "@/components/custom/cart-manager";
import { Footer } from "@/components/custom/footer";
import SecondaryNavbar from "@/components/custom/secondary-navbar";

const CartPage = () => {
  return (
    <>
      <SecondaryNavbar pageName="Cart" />

      <CartManager />
    </>
  );
};

export default CartPage;
