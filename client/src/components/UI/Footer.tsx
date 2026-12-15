import Image from "next/image"
import Link from "next/link"
import logo from '@/assets/logo.png';

const Footer = () => {
    return (
        <div className="">
            <footer className="text-center text-lg-start text-white bg-secondary">
                <div className="container p-4 pb-0">
                    <section className="">
                        <div className="row">
                            <div className="col-md-3 col-lg-3 col-xl-3 mx-auto mt-3">
                                <h6 className="text-uppercase mb-2 font-weight-bold">
                                    DONE TECH
                                </h6>
                                <div className="mb-2">
                                    <Image src={logo} width={140} height={53} alt="DONE TECH" />
                                </div>
                                <p>
                                    Vente, échange, accessoires et réparation de smartphones, tablettes, PC et Mac.
                                </p>
                            </div>

                            <hr className="w-100 clearfix d-md-none" />

                            <div className="col-md-2 col-lg-2 col-xl-2 mx-auto mt-3">
                                <h6 className="text-uppercase mb-4 font-weight-bold">Services</h6>
                                <p>
                                    <a className="text-white" href="/contact">Nous contacter</a>
                                </p>
                                <p>
                                    <a className="text-white" href="/blog">Actualités</a>
                                </p>
                                <p>
                                    <a className="text-white" href="/get-appointment">Prendre rendez-vous</a>
                                </p>
                                <p>
                                    <a className="text-white" href="/about">À propos</a>
                                </p>
                            </div>

                            <hr className="w-100 clearfix d-md-none" />

                            <div className="col-md-3 col-lg-2 col-xl-2 mx-auto mt-3">
                                <h6 className="text-uppercase mb-4 font-weight-bold">
                                    Liens utiles
                                </h6>
                                <p>
                                    <Link className="text-white" href="/products">Nos produits</Link>
                                </p>
                                <p>
                                    <Link className="text-white" href="/login">Se connecter</Link>
                                </p>
                                <p>
                                    <Link className="text-white" href="/signup">Créer un compte</Link>
                                </p>
                                <p>
                                    <Link className="text-white" href="/contact">Besoin d’aide ?</Link>
                                </p>
                            </div>

                            <hr className="w-100 clearfix d-md-none" />

                            <div className="col-md-4 col-lg-3 col-xl-3 mx-auto mt-3">
                                <h6 className="text-uppercase mb-4 font-weight-bold">Contact</h6>
                                <p><i className="ri-map-pin-line mr-3" aria-hidden="true"></i> Yasser Arafet, rond-point mosquée Errahmen</p>
                                <p><i className="ri-phone-line mr-3" aria-hidden="true"></i> <a className="text-white" href="tel:+21652548570">52 548 570</a></p>
                            </div>
                        </div>
                    </section>

                    <hr className="my-3" />

                    <section className="p-3 pt-0">
                        <div className="row d-flex align-items-center">

                            <div className="col-md-7 col-lg-8 text-center text-md-start">
                                <div className="p-3">
                                    © {new Date().getFullYear()} DONE TECH
                                </div>
                            </div>
                            <div className="col-md-5 col-lg-4 ml-lg-0 text-center text-md-end">

                                <a className="btn btn-outline-light btn-floating m-1" href="https://www.facebook.com/DONETECHSAHLOUL" target="_blank" rel="noreferrer" aria-label="Facebook">
                                    <i className="ri-facebook-fill"></i>
                                </a>

                                <a className="btn btn-outline-light btn-floating m-1" href="https://www.instagram.com/done_tech_sahloull/" target="_blank" rel="noreferrer" aria-label="Instagram">
                                    <i className="ri-instagram-line"></i>
                                </a>
                            </div>
                        </div>
                    </section>
                </div>
            </footer>
        </div>
    )
}
export default Footer