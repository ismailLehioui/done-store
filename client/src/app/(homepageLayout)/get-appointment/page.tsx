'use client';

import Form from '@/components/Forms/Form';
import FormDatePicker from '@/components/Forms/FormDatePicker';
import FormSelectField from '@/components/Forms/FormSelectField';
import FormTextArea from '@/components/Forms/FormTextArea';
import UploadImage from '@/components/Forms/uploadImage';
import { DeviceTypeOptions, deviceIssueOptions } from '@/constants/global';
import { useAddServiceMutation } from '@/redux/api/serviceApi';
import { isLoggedIn } from '@/service/auth.service';
import { ArrowRightOutlined, CheckCircleOutlined, EnvironmentOutlined, HomeOutlined, PhoneOutlined, ToolOutlined } from '@ant-design/icons';
import { Button, ConfigProvider, message } from 'antd';
import frFR from 'antd/locale/fr_FR';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import Swal from 'sweetalert2';
import styles from './appointment.module.css';

const issueTranslations: Record<string, string> = {
    'Screen Damage': 'Écran cassé ou endommagé',
    'Battery Problems': 'Problème de batterie',
    'Charging Port Issues': 'Port de charge défectueux',
    'Software and Operating System Problems': 'Problème logiciel ou système',
    'Water Damage': 'Dégât des eaux',
    'Camera Malfunctions': 'Problème de caméra',
    'Audio Issues': 'Problème de son',
    'Button or Touchscreen Problems': 'Bouton ou écran tactile défectueux',
    'Connectivity Issues': 'Problème de connexion',
    'Data Recovery': 'Récupération de données',
    "Device Won't Turn On": 'L’appareil ne s’allume plus',
    'Slow Performance': 'Lenteur de l’appareil',
    'Device Lock or Password Issues': 'Verrouillage ou mot de passe',
    'Signal Reception Problems': 'Problème de réception réseau',
    'Malware or Virus Removal': 'Virus ou logiciel malveillant',
    'Component Replacement': 'Remplacement d’un composant',
    'Device Cleaning': 'Nettoyage de l’appareil',
    'Device Upgrades': 'Mise à niveau de l’appareil',
    'Insurance Claims': 'Demande liée à une assurance',
    'Customer Education': 'Conseil d’utilisation',
};

const translatedIssueOptions = deviceIssueOptions.map((option) => ({
    ...option,
    label: issueTranslations[option.value] || option.label,
}));

const getErrorMessage = (error: unknown) => {
    if (error instanceof Error) {
        return error.message;
    }

    if (error && typeof error === 'object' && 'data' in error) {
        const data = error.data;
        if (typeof data === 'string') {
            return data;
        }
        if (data && typeof data === 'object' && 'message' in data && typeof data.message === 'string') {
            return data.message;
        }
    }

    return 'Votre demande n’a pas pu être envoyée. Veuillez réessayer.';
};

const GetAppointment = () => {
    const router = useRouter();

    if (typeof window !== 'undefined' && !isLoggedIn()) {
        router.push('/login');
    }

    const [addService] = useAddServiceMutation();

    const serviceRequestOnSubmit = async (values: any) => {
        message.loading('Envoi de votre demande...');
        const obj = { ...values };
        const file = obj.file;
        delete obj.file;

        const formData = new FormData();
        formData.append('file', file);
        formData.append('data', JSON.stringify(obj));

        try {
            await addService(formData).unwrap();
            message.success('Votre demande a bien été envoyée.');
            await Swal.fire({
                icon: 'success',
                title: 'Demande envoyée',
                text: 'Notre équipe vous contactera pour confirmer votre rendez-vous.',
                showConfirmButton: false,
                timer: 4000,
            });
            router.push('/customer/service-request');
        } catch (error: unknown) {
            message.error(getErrorMessage(error));
        }
    };

    return (
        <ConfigProvider locale={frFR}>
            <main className={styles.page}>
                <section className={styles.hero}>
                    <div className={styles.container}>
                        <nav className={styles.breadcrumbs} aria-label="Fil d’Ariane">
                            <Link href="/">
                                <HomeOutlined aria-hidden="true" />
                                Accueil
                            </Link>
                            <span aria-hidden="true">/</span>
                            <span aria-current="page">Rendez-vous</span>
                        </nav>

                        <div className={styles.heroContent}>
                            <div className={styles.heroCopy}>
                                <span className={styles.eyebrow}>Réparation & accompagnement</span>
                                <h1>
                                    Parlons de votre <span>appareil.</span>
                                </h1>
                                <p>
                                    Décrivez le problème et indiquez la date qui vous convient.
                                    Notre équipe vous recontactera pour confirmer la prise en charge.
                                </p>
                            </div>

                            <div className={styles.heroNote}>
                                <span className={styles.noteIcon}>
                                    <CheckCircleOutlined aria-hidden="true" />
                                </span>
                                <div>
                                    <strong>Une demande simple, sans détour</strong>
                                    <p>Quelques informations suffisent pour préparer votre rendez-vous.</p>
                                </div>
                            </div>
                        </div>
                    </div>
                </section>

                <section className={styles.content}>
                    <div className={styles.container}>
                        <header className={styles.sectionHeading}>
                            <span className={styles.sectionEyebrow}>Prise en charge</span>
                            <h2>Préparons la réparation</h2>
                            <p>
                                Partagez les détails utiles pour que notre équipe puisse mieux vous accompagner.
                            </p>
                        </header>

                        <div className={styles.bookingLayout}>
                            <section className={styles.formCard} aria-labelledby="appointment-form-title">
                                <div className={styles.formHeader}>
                                    <span className={styles.formIcon}>
                                        <ToolOutlined aria-hidden="true" />
                                    </span>
                                    <div>
                                        <h2 id="appointment-form-title">Votre demande de rendez-vous</h2>
                                        <p>Les champs vous aident à décrire votre besoin.</p>
                                    </div>
                                </div>

                                <Form submitHandler={serviceRequestOnSubmit}>
                                    <div className={styles.fieldGrid}>
                                        <div className={styles.field}>
                                            <span className={styles.fieldLabel}>Type d’appareil</span>
                                            <FormSelectField
                                                name="deviceType"
                                                options={DeviceTypeOptions}
                                                placeholder="Choisissez votre appareil"
                                            />
                                        </div>

                                        <div className={styles.field}>
                                            <span className={styles.fieldLabel}>Problème constaté</span>
                                            <FormSelectField
                                                name="deviceIssue"
                                                options={translatedIssueOptions}
                                                placeholder="Sélectionnez le problème"
                                            />
                                        </div>

                                        <div className={`${styles.field} ${styles.fieldFull}`}>
                                            <span className={styles.fieldLabel}>Description du problème</span>
                                            <FormTextArea
                                                name="issueDescription"
                                                placeholder="Décrivez le problème et les symptômes observés..."
                                                rows={5}
                                            />
                                        </div>

                                        <div className={`${styles.field} ${styles.uploadField}`}>
                                            <span className={styles.fieldLabel}>Photo de l’appareil (facultatif)</span>
                                            <UploadImage name="file" buttonLabel="Ajouter une photo" />
                                            <small>Formats JPG ou PNG, 2 Mo maximum.</small>
                                        </div>

                                        <div className={`${styles.field} ${styles.dateField}`}>
                                            <FormDatePicker name="appointment_date" label="Date souhaitée" />
                                            <small>Nous vous contacterons pour confirmer le créneau.</small>
                                        </div>
                                    </div>

                                    <div className={styles.formFooter}>
                                        <p>
                                            <CheckCircleOutlined aria-hidden="true" />
                                            Votre demande sera confirmée par notre équipe.
                                        </p>
                                        <Button
                                            htmlType="submit"
                                            type="primary"
                                            className={styles.submitButton}
                                            icon={<ArrowRightOutlined aria-hidden="true" />}
                                        >
                                            Envoyer ma demande
                                        </Button>
                                    </div>
                                </Form>
                            </section>

                            <aside className={styles.sideColumn} aria-label="Informations utiles">
                                <section className={styles.stepsCard}>
                                    <span className={styles.sectionEyebrow}>Comment ça marche</span>
                                    <h2>Un accompagnement en 3 étapes</h2>
                                    <ol>
                                        <li>
                                            <span>01</span>
                                            <div>
                                                <strong>Décrivez votre appareil</strong>
                                                <p>Indiquez le modèle et le problème rencontré.</p>
                                            </div>
                                        </li>
                                        <li>
                                            <span>02</span>
                                            <div>
                                                <strong>Choisissez une date souhaitée</strong>
                                                <p>Ajoutez une photo si elle peut aider au diagnostic.</p>
                                            </div>
                                        </li>
                                        <li>
                                            <span>03</span>
                                            <div>
                                                <strong>Nous vous recontactons</strong>
                                                <p>La date sera confirmée par notre équipe.</p>
                                            </div>
                                        </li>
                                    </ol>
                                </section>

                                <section className={styles.contactCard}>
                                    <h2>Besoin d’un conseil ?</h2>
                                    <p>Notre équipe est à votre écoute.</p>
                                    <a className={styles.contactLink} href="tel:+21652548570">
                                        <PhoneOutlined aria-hidden="true" />
                                        +216 52 548 570
                                        <ArrowRightOutlined aria-hidden="true" />
                                    </a>
                                    <a
                                        className={styles.addressLink}
                                        href="https://www.google.com/maps/search/?api=1&query=Yasser+Arafet%2C+rond-point+mosqu%C3%A9e+Errahmen"
                                        target="_blank"
                                        rel="noreferrer"
                                    >
                                        <EnvironmentOutlined aria-hidden="true" />
                                        Yasser Arafet, rond-point mosquée Errahmen
                                    </a>
                                </section>
                            </aside>
                        </div>
                    </div>
                </section>
            </main>
        </ConfigProvider>
    );
};

export default GetAppointment;
