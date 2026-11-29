import React, { useState } from "react";
import { useCart } from "@/hooks/useCart";
import { useProductModal } from "@/contexts/ProductModalContext";
import { useWhatsApp } from "@/hooks/useWhatsApp";

import { AiOutlineHome, AiOutlineShoppingCart } from "react-icons/ai";
import { BsSearch, BsWhatsapp } from "react-icons/bs";
import { CiUser } from "react-icons/ci";

import styles from "./FooterApp.module.scss";
import { BtnLink } from "../Common";
import { Button, Modal, ModalBody, ModalFooter, FormGroup } from "reactstrap";

export function FooterApp() {
  const { total } = useCart();
  const { openCartModal } = useProductModal();
  const { generateWhatsAppLink, items, seller, selectedItem, handleItemClick } =
    useWhatsApp();
  const [isOpen2, setIsOpen2] = useState(false);

  const toggleModal2 = () => setIsOpen2((prev) => !prev);

  const addData = () => {
    const whatsappLink = generateWhatsAppLink(
      selectedItem,
      "Hola, me gustaría obtener más información sobre sus productos."
    );
    window.location.href = whatsappLink;
    toggleModal2();
  };

  return (
    <div className={styles.btnWhatsapp}>
      <div className={styles.paneluser}>
        <BtnLink link={"/"} title={"HOME"} logo={<AiOutlineHome size={20} />} />

        <BtnLink
          link={"/featured"}
          title={"BUSCAR"}
          logo={<BsSearch size={20} />}
        />

        <Button
          className={styles.whatsapp}
          color="success"
          onClick={toggleModal2}
        >
          <BsWhatsapp size={20} color="#ffffff" />
        </Button>

        <div className={styles.cart}>
          <p>{total}</p>
          <BtnLink
            onClick={openCartModal}
            title={"CART"}
            logo={<AiOutlineShoppingCart size={20} />}
          />
        </div>

        <BtnLink
          link={"/portal"}
          title={"PORTAL"}
          logo={<CiUser size={20} />}
        />
      </div>

      <Modal centered isOpen={isOpen2} toggle={toggleModal2}>
        <ModalBody>
          <FormGroup>
            {items.map((item, index) => (
              <Button
                key={`phone-${item}`}
                color="success"
                outline
                size="sm"
                className={index === selectedItem ? "selected" : ""}
                onClick={() => handleItemClick(item)}
              >
                <BsWhatsapp size={20} /> Línea {index + 1}
                <p>{seller[index]}</p>
              </Button>
            ))}
          </FormGroup>
        </ModalBody>
        <ModalFooter>
          <Button outline size="sm" color="secondary" onClick={toggleModal2}>
            Cancelar
          </Button>
          <Button size="sm" color="success" onClick={addData}>
            Aceptar
          </Button>
        </ModalFooter>
      </Modal>
    </div>
  );
}
