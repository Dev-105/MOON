-- phpMyAdmin SQL Dump
-- version 5.2.1
-- https://www.phpmyadmin.net/
--
-- Host: 127.0.0.1
-- Generation Time: Jan 12, 2026 at 05:19 PM
-- Server version: 10.4.32-MariaDB
-- PHP Version: 8.2.12

SET SQL_MODE = "NO_AUTO_VALUE_ON_ZERO";
START TRANSACTION;
SET time_zone = "+00:00";


/*!40101 SET @OLD_CHARACTER_SET_CLIENT=@@CHARACTER_SET_CLIENT */;
/*!40101 SET @OLD_CHARACTER_SET_RESULTS=@@CHARACTER_SET_RESULTS */;
/*!40101 SET @OLD_COLLATION_CONNECTION=@@COLLATION_CONNECTION */;
/*!40101 SET NAMES utf8mb4 */;

--
-- Database: `mastage`
--

DELIMITER $$
--
-- Procedures
--
CREATE DEFINER=`root`@`localhost` PROCEDURE `count_places_disponibles` (IN `p_offre_id` INT)   BEGIN
    SELECT os.nb_places - COUNT(c.id) as places_restantes
    FROM offres_stage os
    LEFT JOIN candidatures c ON os.id = c.offre_id AND c.statut = 'acceptee'
    WHERE os.id = p_offre_id
    GROUP BY os.id;
END$$

CREATE DEFINER=`root`@`localhost` PROCEDURE `delete_candidature` (IN `p_id` INT)   BEGIN
    DELETE FROM candidatures WHERE id = p_id;
END$$

CREATE DEFINER=`root`@`localhost` PROCEDURE `delete_entreprise` (IN `p_id` INT)   BEGIN
    DELETE FROM entreprises WHERE id = p_id;
END$$

CREATE DEFINER=`root`@`localhost` PROCEDURE `delete_evaluation` (IN `p_id` INT)   BEGIN
    DELETE FROM evaluations WHERE id = p_id;
END$$

CREATE DEFINER=`root`@`localhost` PROCEDURE `delete_log_systeme` (IN `p_id` INT)   BEGIN
    DELETE FROM logs_systeme WHERE id = p_id;
END$$

CREATE DEFINER=`root`@`localhost` PROCEDURE `delete_offre_stage` (IN `p_id` INT)   BEGIN
    DELETE FROM offres_stage WHERE id = p_id;
END$$

CREATE DEFINER=`root`@`localhost` PROCEDURE `delete_rapport` (IN `p_id` INT)   BEGIN
    DELETE FROM rapports WHERE id = p_id;
END$$

CREATE DEFINER=`root`@`localhost` PROCEDURE `delete_stage` (IN `p_id` INT)   BEGIN
    DELETE FROM stages WHERE id = p_id;
END$$

CREATE DEFINER=`root`@`localhost` PROCEDURE `delete_utilisateur` (IN `p_id` INT)   BEGIN
    DELETE FROM utilisateurs WHERE id = p_id;
END$$

CREATE DEFINER=`root`@`localhost` PROCEDURE `get_candidatures_etudiant` (IN `p_etudiant_id` INT)   BEGIN
    SELECT 
        c.*,
        os.titre,
        os.description,
        os.duree,
        os.statut as offre_statut,
        e.nom as entreprise_nom,
        e.ville as entreprise_ville
    FROM candidatures c
    JOIN offres_stage os ON c.offre_id = os.id
    JOIN entreprises e ON os.entreprise_id = e.id
    WHERE c.etudiant_id = p_etudiant_id
    ORDER BY c.date_candidature DESC;
END$$

CREATE DEFINER=`root`@`localhost` PROCEDURE `get_candidatures_offre` (IN `p_offre_id` INT)   BEGIN
    SELECT 
        c.*,
        u.first_name,
        u.last_name,
        u.email,
        u.phone,
        u.ville
    FROM candidatures c
    JOIN utilisateurs u ON c.etudiant_id = u.id
    WHERE c.offre_id = p_offre_id
    ORDER BY c.date_candidature;
END$$

CREATE DEFINER=`root`@`localhost` PROCEDURE `get_evaluations_stage` (IN `p_stage_id` INT)   BEGIN
    SELECT 
        e.*,
        CASE 
            WHEN e.type = 'entreprise' THEN 'Évaluation entreprise'
            WHEN e.type = 'pedagogique' THEN 'Évaluation pédagogique'
        END as type_nom
    FROM evaluations e
    WHERE e.stage_id = p_stage_id
    ORDER BY e.type, e.created_at;
END$$

CREATE DEFINER=`root`@`localhost` PROCEDURE `get_stage_details` (IN `p_stage_id` INT)   BEGIN
    SELECT 
        s.*,
        u.first_name as etudiant_prenom,
        u.last_name as etudiant_nom,
        u.email as etudiant_email,
        u.phone as etudiant_phone,
        e.nom as entreprise_nom,
        e.email as entreprise_email,
        e.phone as entreprise_phone,
        enc.first_name as encadrant_prenom,
        enc.last_name as encadrant_nom,
        enc.email as encadrant_email,
        os.titre as offre_titre,
        os.description as offre_description
    FROM stages s
    LEFT JOIN utilisateurs u ON s.etudiant_id = u.id
    LEFT JOIN entreprises e ON s.entreprise_id = e.id
    LEFT JOIN utilisateurs enc ON s.encadrant_id = enc.id
    LEFT JOIN offres_stage os ON s.offre_id = os.id
    WHERE s.id = p_stage_id;
END$$

CREATE DEFINER=`root`@`localhost` PROCEDURE `get_statistiques` ()   BEGIN
    -- Total counts
    SELECT 
        (SELECT COUNT(*) FROM utilisateurs WHERE role = 'etudiant') as total_etudiants,
        (SELECT COUNT(*) FROM utilisateurs WHERE role = 'encadrant') as total_encadrants,
        (SELECT COUNT(*) FROM entreprises) as total_entreprises,
        (SELECT COUNT(*) FROM offres_stage) as total_offres,
        (SELECT COUNT(*) FROM candidatures) as total_candidatures,
        (SELECT COUNT(*) FROM stages) as total_stages,
        (SELECT COUNT(*) FROM stages WHERE etat = 'en_cours') as stages_en_cours,
        (SELECT COUNT(*) FROM stages WHERE etat = 'termine') as stages_termines;
END$$

CREATE DEFINER=`root`@`localhost` PROCEDURE `insert_candidature` (IN `p_etudiant_id` INT, IN `p_offre_id` INT, IN `p_statut` VARCHAR(50))   BEGIN
           IF check_student_accepted_in_offer(p_offre_id, p_etudiant_id) = 1 THEN
             SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Student already accepted for this offer';
           END IF;

           INSERT INTO candidatures (etudiant_id, offre_id, statut, created_at, updated_at)
           VALUES (p_etudiant_id, p_offre_id, COALESCE(p_statut, 'en_attente'), NOW(), NOW());
         END$$

CREATE DEFINER=`root`@`localhost` PROCEDURE `insert_entreprise` (IN `p_nom` VARCHAR(150), IN `p_email` VARCHAR(150), IN `p_password` VARCHAR(255), IN `p_phone` VARCHAR(20), IN `p_ville` VARCHAR(100), IN `p_description` TEXT)   BEGIN
    INSERT INTO entreprises (nom, email, password, phone, ville, description)
    VALUES (p_nom, p_email, p_password, p_phone, p_ville, p_description);
END$$

CREATE DEFINER=`root`@`localhost` PROCEDURE `insert_evaluation` (IN `p_stage_id` INT, IN `p_type` ENUM('entreprise','pedagogique'), IN `p_note` DECIMAL(5,2), IN `p_commentaire` TEXT)   BEGIN
    INSERT INTO evaluations (stage_id, type, note, commentaire)
    VALUES (p_stage_id, p_type, p_note, p_commentaire);
END$$

CREATE DEFINER=`root`@`localhost` PROCEDURE `insert_log_systeme` (IN `p_utilisateur_id` INT, IN `p_action` VARCHAR(255))   BEGIN
    INSERT INTO logs_systeme (utilisateur_id, action)
    VALUES (p_utilisateur_id, p_action);
END$$

CREATE DEFINER=`root`@`localhost` PROCEDURE `insert_offre_stage` (IN `p_entreprise_id` INT, IN `p_titre` VARCHAR(150), IN `p_description` TEXT, IN `p_duree` INT, IN `p_competences` TEXT, IN `p_nb_places` INT, IN `p_statut` ENUM('ouverte','fermee'))   BEGIN
    INSERT INTO offres_stage (entreprise_id, titre, description, duree, competences, nb_places, statut)
    VALUES (p_entreprise_id, p_titre, p_description, p_duree, p_competences, p_nb_places, COALESCE(p_statut, 'ouverte'));
END$$

CREATE DEFINER=`root`@`localhost` PROCEDURE `insert_rapport` (IN `p_stage_id` INT, IN `p_fichier` VARCHAR(255))   BEGIN
    INSERT INTO rapports (stage_id, fichier)
    VALUES (p_stage_id, p_fichier);
END$$

CREATE DEFINER=`root`@`localhost` PROCEDURE `insert_stage` (IN `p_etudiant_id` INT, IN `p_entreprise_id` INT, IN `p_encadrant_id` INT, IN `p_offre_id` INT, IN `p_date_debut` DATE, IN `p_date_fin` DATE, IN `p_etat` ENUM('en_cours','termine','cloture'))   BEGIN
    INSERT INTO stages (etudiant_id, entreprise_id, encadrant_id, offre_id, date_debut, date_fin, etat)
    VALUES (p_etudiant_id, p_entreprise_id, p_encadrant_id, p_offre_id, p_date_debut, p_date_fin, COALESCE(p_etat, 'en_cours'));
END$$

CREATE DEFINER=`root`@`localhost` PROCEDURE `insert_utilisateur` (IN `p_first_name` VARCHAR(100), IN `p_last_name` VARCHAR(100), IN `p_email` VARCHAR(150), IN `p_password` VARCHAR(255), IN `p_role` ENUM('etudiant','encadrant','admin'), IN `p_phone` VARCHAR(20), IN `p_ville` VARCHAR(100))   BEGIN
    INSERT INTO utilisateurs (first_name, last_name, email, password, role, phone, ville)
    VALUES (p_first_name, p_last_name, p_email, p_password, p_role, p_phone, p_ville);
END$$

CREATE DEFINER=`root`@`localhost` PROCEDURE `search_offres` (IN `p_search` VARCHAR(255), IN `p_ville` VARCHAR(100), IN `p_duree_min` INT, IN `p_duree_max` INT, IN `p_statut` VARCHAR(20))   BEGIN
    SELECT 
        os.*,
        e.nom as entreprise_nom,
        e.ville as entreprise_ville,
        e.description as entreprise_description
    FROM offres_stage os
    JOIN entreprises e ON os.entreprise_id = e.id
    WHERE (p_search IS NULL OR 
           os.titre LIKE CONCAT('%', p_search, '%') OR
           os.description LIKE CONCAT('%', p_search, '%') OR
           os.competences LIKE CONCAT('%', p_search, '%'))
    AND (p_ville IS NULL OR e.ville LIKE CONCAT('%', p_ville, '%'))
    AND (p_duree_min IS NULL OR os.duree >= p_duree_min)
    AND (p_duree_max IS NULL OR os.duree <= p_duree_max)
    AND (p_statut IS NULL OR os.statut = p_statut)
    ORDER BY os.created_at DESC;
END$$

CREATE DEFINER=`root`@`localhost` PROCEDURE `select_candidatures` (IN `p_id` INT, IN `p_etudiant_id` INT, IN `p_offre_id` INT, IN `p_statut` VARCHAR(20))   BEGIN
    SELECT c.*, 
           u.first_name as etudiant_prenom,
           u.last_name as etudiant_nom,
           os.titre as offre_titre,
           e.nom as entreprise_nom
    FROM candidatures c
    JOIN utilisateurs u ON c.etudiant_id = u.id
    JOIN offres_stage os ON c.offre_id = os.id
    JOIN entreprises e ON os.entreprise_id = e.id
    WHERE (p_id IS NULL OR c.id = p_id)
    AND (p_etudiant_id IS NULL OR c.etudiant_id = p_etudiant_id)
    AND (p_offre_id IS NULL OR c.offre_id = p_offre_id)
    AND (p_statut IS NULL OR c.statut = p_statut);
END$$

CREATE DEFINER=`root`@`localhost` PROCEDURE `select_entreprises` (IN `p_id` INT, IN `p_search` VARCHAR(255))   BEGIN
    SELECT * FROM entreprises
    WHERE (p_id IS NULL OR id = p_id)
    AND (p_search IS NULL OR 
         nom LIKE CONCAT('%', p_search, '%') OR
         email LIKE CONCAT('%', p_search, '%') OR
         ville LIKE CONCAT('%', p_search, '%'));
END$$

CREATE DEFINER=`root`@`localhost` PROCEDURE `select_evaluations` (IN `p_id` INT, IN `p_stage_id` INT, IN `p_type` VARCHAR(20))   BEGIN
    SELECT e.*,
           s.date_debut,
           s.date_fin,
           u.first_name as etudiant_prenom,
           u.last_name as etudiant_nom
    FROM evaluations e
    JOIN stages s ON e.stage_id = s.id
    JOIN utilisateurs u ON s.etudiant_id = u.id
    WHERE (p_id IS NULL OR e.id = p_id)
    AND (p_stage_id IS NULL OR e.stage_id = p_stage_id)
    AND (p_type IS NULL OR e.type = p_type);
END$$

CREATE DEFINER=`root`@`localhost` PROCEDURE `select_logs_systeme` (IN `p_id` INT, IN `p_utilisateur_id` INT, IN `p_date_debut` TIMESTAMP, IN `p_date_fin` TIMESTAMP)   BEGIN
    SELECT l.*,
           u.first_name,
           u.last_name,
           u.email
    FROM logs_systeme l
    LEFT JOIN utilisateurs u ON l.utilisateur_id = u.id
    WHERE (p_id IS NULL OR l.id = p_id)
    AND (p_utilisateur_id IS NULL OR l.utilisateur_id = p_utilisateur_id)
    AND (p_date_debut IS NULL OR l.date_action >= p_date_debut)
    AND (p_date_fin IS NULL OR l.date_action <= p_date_fin)
    ORDER BY l.date_action DESC;
END$$

CREATE DEFINER=`root`@`localhost` PROCEDURE `select_offres_stage` (IN `p_id` INT, IN `p_entreprise_id` INT, IN `p_statut` VARCHAR(20), IN `p_search` VARCHAR(255))   BEGIN
    SELECT os.*, e.nom as entreprise_nom
    FROM offres_stage os
    JOIN entreprises e ON os.entreprise_id = e.id
    WHERE (p_id IS NULL OR os.id = p_id)
    AND (p_entreprise_id IS NULL OR os.entreprise_id = p_entreprise_id)
    AND (p_statut IS NULL OR os.statut = p_statut)
    AND (p_search IS NULL OR 
         os.titre LIKE CONCAT('%', p_search, '%') OR
         os.description LIKE CONCAT('%', p_search, '%'));
END$$

CREATE DEFINER=`root`@`localhost` PROCEDURE `select_rapports` (IN `p_id` INT, IN `p_stage_id` INT)   BEGIN
    SELECT r.*,
           s.date_debut,
           s.date_fin,
           u.first_name as etudiant_prenom,
           u.last_name as etudiant_nom
    FROM rapports r
    JOIN stages s ON r.stage_id = s.id
    JOIN utilisateurs u ON s.etudiant_id = u.id
    WHERE (p_id IS NULL OR r.id = p_id)
    AND (p_stage_id IS NULL OR r.stage_id = p_stage_id);
END$$

CREATE DEFINER=`root`@`localhost` PROCEDURE `select_stages` (IN `p_id` INT, IN `p_etudiant_id` INT, IN `p_entreprise_id` INT, IN `p_encadrant_id` INT, IN `p_etat` VARCHAR(20))   BEGIN
    SELECT s.*,
           u.first_name as etudiant_prenom,
           u.last_name as etudiant_nom,
           e.nom as entreprise_nom,
           enc.first_name as encadrant_prenom,
           enc.last_name as encadrant_nom,
           os.titre as offre_titre
    FROM stages s
    LEFT JOIN utilisateurs u ON s.etudiant_id = u.id
    LEFT JOIN entreprises e ON s.entreprise_id = e.id
    LEFT JOIN utilisateurs enc ON s.encadrant_id = enc.id
    LEFT JOIN offres_stage os ON s.offre_id = os.id
    WHERE (p_id IS NULL OR s.id = p_id)
    AND (p_etudiant_id IS NULL OR s.etudiant_id = p_etudiant_id)
    AND (p_entreprise_id IS NULL OR s.entreprise_id = p_entreprise_id)
    AND (p_encadrant_id IS NULL OR s.encadrant_id = p_encadrant_id)
    AND (p_etat IS NULL OR s.etat = p_etat);
END$$

CREATE DEFINER=`root`@`localhost` PROCEDURE `select_utilisateurs` (IN `p_id` INT, IN `p_role` VARCHAR(20), IN `p_search` VARCHAR(255))   BEGIN
    SELECT * FROM utilisateurs
    WHERE (p_id IS NULL OR id = p_id)
    AND (p_role IS NULL OR role = p_role)
    AND (p_search IS NULL OR 
         CONCAT(first_name, ' ', last_name) LIKE CONCAT('%', p_search, '%') OR
         email LIKE CONCAT('%', p_search, '%') OR
         ville LIKE CONCAT('%', p_search, '%'));
END$$

CREATE DEFINER=`root`@`localhost` PROCEDURE `update_candidature` (IN `p_id` INT, IN `p_statut` VARCHAR(50))   BEGIN
           DECLARE p_etudiant_id INT;
           SELECT etudiant_id INTO p_etudiant_id FROM candidatures WHERE id = p_id;

           IF p_statut = 'acceptee' THEN
             IF check_student_has_active_internship(p_etudiant_id) = 1 THEN
               SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Student already has an active internship';
             ELSE
               UPDATE candidatures SET statut = p_statut, updated_at = NOW() WHERE id = p_id;
             END IF;
           ELSE
             UPDATE candidatures SET statut = p_statut, updated_at = NOW() WHERE id = p_id;
           END IF;
         END$$

CREATE DEFINER=`root`@`localhost` PROCEDURE `update_entreprise` (IN `p_id` INT, IN `p_nom` VARCHAR(150), IN `p_email` VARCHAR(150), IN `p_password` VARCHAR(255), IN `p_phone` VARCHAR(20), IN `p_ville` VARCHAR(100), IN `p_description` TEXT)   BEGIN
    UPDATE entreprises
    SET nom = COALESCE(p_nom, nom),
        email = COALESCE(p_email, email),
        password = COALESCE(p_password, password),
        phone = COALESCE(p_phone, phone),
        ville = COALESCE(p_ville, ville),
        description = COALESCE(p_description, description)
    WHERE id = p_id;
END$$

CREATE DEFINER=`root`@`localhost` PROCEDURE `update_evaluation` (IN `p_id` INT, IN `p_note` DECIMAL(5,2), IN `p_commentaire` TEXT)   BEGIN
    UPDATE evaluations
    SET note = COALESCE(p_note, note),
        commentaire = COALESCE(p_commentaire, commentaire)
    WHERE id = p_id;
END$$

CREATE DEFINER=`root`@`localhost` PROCEDURE `update_offre_stage` (IN `p_id` INT, IN `p_titre` VARCHAR(150), IN `p_description` TEXT, IN `p_duree` INT, IN `p_competences` TEXT, IN `p_nb_places` INT, IN `p_statut` ENUM('ouverte','fermee'))   BEGIN
    UPDATE offres_stage
    SET titre = COALESCE(p_titre, titre),
        description = COALESCE(p_description, description),
        duree = COALESCE(p_duree, duree),
        competences = COALESCE(p_competences, competences),
        nb_places = COALESCE(p_nb_places, nb_places),
        statut = COALESCE(p_statut, statut)
    WHERE id = p_id;
END$$

CREATE DEFINER=`root`@`localhost` PROCEDURE `update_rapport` (IN `p_id` INT, IN `p_fichier` VARCHAR(255))   BEGIN
    UPDATE rapports
    SET fichier = COALESCE(p_fichier, fichier)
    WHERE id = p_id;
END$$

CREATE DEFINER=`root`@`localhost` PROCEDURE `update_stage` (IN `p_id` INT, IN `p_encadrant_id` INT, IN `p_date_debut` DATE, IN `p_date_fin` DATE, IN `p_etat` ENUM('en_cours','termine','cloture'), IN `p_note_finale` DECIMAL(5,2))   BEGIN
    UPDATE stages
    SET encadrant_id = COALESCE(p_encadrant_id, encadrant_id),
        date_debut = COALESCE(p_date_debut, date_debut),
        date_fin = COALESCE(p_date_fin, date_fin),
        etat = COALESCE(p_etat, etat),
        note_finale = COALESCE(p_note_finale, note_finale)
    WHERE id = p_id;
END$$

CREATE DEFINER=`root`@`localhost` PROCEDURE `update_utilisateur` (IN `p_id` INT, IN `p_first_name` VARCHAR(100), IN `p_last_name` VARCHAR(100), IN `p_email` VARCHAR(150), IN `p_password` VARCHAR(255), IN `p_role` ENUM('etudiant','encadrant','admin'), IN `p_phone` VARCHAR(20), IN `p_ville` VARCHAR(100))   BEGIN
    UPDATE utilisateurs
    SET first_name = COALESCE(p_first_name, first_name),
        last_name = COALESCE(p_last_name, last_name),
        email = COALESCE(p_email, email),
        password = COALESCE(p_password, password),
        role = COALESCE(p_role, role),
        phone = COALESCE(p_phone, phone),
        ville = COALESCE(p_ville, ville)
    WHERE id = p_id;
END$$

--
-- Functions
--
CREATE DEFINER=`root`@`localhost` FUNCTION `check_student_accepted_in_offer` (`p_offre_id` INT, `p_etudiant_id` INT) RETURNS TINYINT(4) DETERMINISTIC BEGIN
           DECLARE cnt INT DEFAULT 0;
           SELECT COUNT(*) INTO cnt
             FROM candidatures
             WHERE offre_id = p_offre_id
               AND etudiant_id = p_etudiant_id
               AND statut = 'acceptee';
           RETURN IF(cnt > 0, 1, 0);
         END$$

CREATE DEFINER=`root`@`localhost` FUNCTION `check_student_has_active_internship` (`p_etudiant_id` INT) RETURNS TINYINT(4) DETERMINISTIC BEGIN
           DECLARE cnt INT DEFAULT 0;
           SELECT COUNT(*) INTO cnt
             FROM stages
             WHERE etudiant_id = p_etudiant_id
               AND etat = 'en_cours';
           RETURN IF(cnt > 0, 1, 0);
         END$$

DELIMITER ;

-- --------------------------------------------------------

--
-- Table structure for table `candidatures`
--

CREATE TABLE `candidatures` (
  `id` int(11) NOT NULL,
  `etudiant_id` int(11) NOT NULL,
  `offre_id` int(11) NOT NULL,
  `statut` enum('en_attente','acceptee','refusee') DEFAULT 'en_attente',
  `date_candidature` timestamp NOT NULL DEFAULT current_timestamp(),
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  `updated_at` timestamp NOT NULL DEFAULT current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Dumping data for table `candidatures`
--

INSERT INTO `candidatures` (`id`, `etudiant_id`, `offre_id`, `statut`, `date_candidature`, `created_at`, `updated_at`) VALUES
(1, 1, 1, 'acceptee', '2026-01-12 02:45:16', '2026-01-12 13:31:55', '2026-01-12 13:32:21'),
(2, 1, 2, 'acceptee', '2026-01-12 10:39:17', '2026-01-12 13:31:55', '2026-01-12 13:32:21'),
(3, 2, 4, 'acceptee', '2026-01-12 13:32:30', '2026-01-12 13:32:30', '2026-01-12 13:36:00');

-- --------------------------------------------------------

--
-- Table structure for table `entreprises`
--

CREATE TABLE `entreprises` (
  `id` int(11) NOT NULL,
  `nom` varchar(150) NOT NULL,
  `email` varchar(150) NOT NULL,
  `password` varchar(255) NOT NULL,
  `phone` varchar(20) DEFAULT NULL,
  `ville` varchar(100) DEFAULT NULL,
  `description` text DEFAULT NULL,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Dumping data for table `entreprises`
--

INSERT INTO `entreprises` (`id`, `nom`, `email`, `password`, `phone`, `ville`, `description`, `created_at`) VALUES
(1, 'cmc', 'admin@cmc-tamsna.ma', '$2y$10$wYHlDsXbKYfXp8p5VNMS4eqrYjTyS.8GN4cmxfy8v.BXyqXygoOmy', '0623232323', 'sale', NULL, '2026-01-12 02:20:46'),
(2, 'anass l3sl ', 'elhansaliyoussef8@gmail.com', '$2y$10$Wz.IO6D.W.4gYule.gXq2uALzGTWzjv7IpS3Ku8yrd9LdaTVkFYJC', '0623232323', 'tamesna', 'hna kanbi3o l3sl wkolchi ', '2026-01-12 11:25:31'),
(3, 'ismail', 'ismail@gmail.com', '$2y$10$Or0qUvblVq0AaTqwphb15.1OK4PYWPdbWR8w2bd4hLddgll2Kcv6a', '0600110011', 'sale', 'it\'s good for a developper ', '2026-01-12 13:07:18');

-- --------------------------------------------------------

--
-- Table structure for table `evaluations`
--

CREATE TABLE `evaluations` (
  `id` int(11) NOT NULL,
  `stage_id` int(11) NOT NULL,
  `type` enum('entreprise','pedagogique') NOT NULL,
  `note` decimal(5,2) NOT NULL,
  `commentaire` text DEFAULT NULL,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

-- --------------------------------------------------------

--
-- Table structure for table `logs_systeme`
--

CREATE TABLE `logs_systeme` (
  `id` int(11) NOT NULL,
  `utilisateur_id` int(11) DEFAULT NULL,
  `action` varchar(255) DEFAULT NULL,
  `date_action` timestamp NOT NULL DEFAULT current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

-- --------------------------------------------------------

--
-- Table structure for table `offres_stage`
--

CREATE TABLE `offres_stage` (
  `id` int(11) NOT NULL,
  `entreprise_id` int(11) NOT NULL,
  `titre` varchar(150) NOT NULL,
  `description` text DEFAULT NULL,
  `duree` int(11) DEFAULT NULL,
  `competences` text DEFAULT NULL,
  `nb_places` int(11) NOT NULL,
  `statut` enum('ouverte','fermee') DEFAULT 'ouverte',
  `created_at` timestamp NOT NULL DEFAULT current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Dumping data for table `offres_stage`
--

INSERT INTO `offres_stage` (`id`, `entreprise_id`, `titre`, `description`, `duree`, `competences`, `nb_places`, `statut`, `created_at`) VALUES
(1, 1, 'stage cmc ', 'make ur selfe here with our work ', 90, 'html css js ..., CSS, JavaScript, Python, Docker, UI/UX Design, Project Management, Problem Solving', 2, 'ouverte', '2026-01-12 02:42:09'),
(2, 1, 'test stage ', 'welcom to beta app for use ur skills to be a other one', 30, 'data analyze , gestion enterprise ,  e-commerce', 5, 'ouverte', '2026-01-12 10:38:40'),
(3, 1, 'last test', 'test for http://localhost:5175/student/offershttp://localhost:5175/student/offers', 60, 'http://localhost:5175/student/offers', 1, 'ouverte', '2026-01-12 11:19:47'),
(4, 3, 'dev team for build an application', 'dev team for build an application dev team for build an application', 30, 'HTML, CSS, JavaScript, PHP, SQL, Git', 3, 'ouverte', '2026-01-12 13:09:14');

-- --------------------------------------------------------

--
-- Table structure for table `rapports`
--

CREATE TABLE `rapports` (
  `id` int(11) NOT NULL,
  `stage_id` int(11) NOT NULL,
  `fichier` varchar(255) DEFAULT NULL,
  `date_depot` timestamp NOT NULL DEFAULT current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

-- --------------------------------------------------------

--
-- Table structure for table `stages`
--

CREATE TABLE `stages` (
  `id` int(11) NOT NULL,
  `etudiant_id` int(11) NOT NULL,
  `entreprise_id` int(11) NOT NULL,
  `encadrant_id` int(11) DEFAULT NULL,
  `offre_id` int(11) DEFAULT NULL,
  `date_debut` date DEFAULT NULL,
  `date_fin` date DEFAULT NULL,
  `etat` enum('en_cours','termine','cloture') DEFAULT 'en_cours',
  `note_finale` decimal(5,2) DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Dumping data for table `stages`
--

INSERT INTO `stages` (`id`, `etudiant_id`, `entreprise_id`, `encadrant_id`, `offre_id`, `date_debut`, `date_fin`, `etat`, `note_finale`) VALUES
(1, 1, 1, NULL, 1, '2026-01-12', NULL, 'en_cours', NULL),
(2, 1, 1, NULL, 2, '2026-01-12', NULL, 'en_cours', NULL),
(3, 2, 3, NULL, 4, '2026-01-12', NULL, 'en_cours', NULL);

-- --------------------------------------------------------

--
-- Table structure for table `utilisateurs`
--

CREATE TABLE `utilisateurs` (
  `id` int(11) NOT NULL,
  `first_name` varchar(100) DEFAULT NULL,
  `last_name` varchar(100) DEFAULT NULL,
  `email` varchar(150) NOT NULL,
  `password` varchar(255) NOT NULL,
  `role` enum('etudiant','encadrant','admin') NOT NULL,
  `phone` varchar(20) DEFAULT NULL,
  `ville` varchar(100) DEFAULT NULL,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Dumping data for table `utilisateurs`
--

INSERT INTO `utilisateurs` (`id`, `first_name`, `last_name`, `email`, `password`, `role`, `phone`, `ville`, `created_at`) VALUES
(1, 'khouilid', 'ayoub', '2006112400106@ofppt-edu.ma', '$2y$10$O6ng.m7oaiCzztskXOK6aOMnUxkLbdi30I7f1ugdaFdMOV4A.Inlq', 'etudiant', '0633549914', 'rabat', '2026-01-12 02:11:20'),
(2, 'khouilid', 'ayoub', 'khouilidayoub4@gmail.com', '$2y$10$IDZDaPKagCmzVGO8oRLKfuIba85Kh2VfPYRVHsw.YPHIJzJwEJAWm', 'etudiant', '0633549914', 'rabat', '2026-01-12 13:11:40'),
(3, 'mahdi', 'ayoub', 'marc.conducteur@stoptop.com', '$2y$10$A4W76BcLf.mfeG8PBU2C9OkXbKK/SNWugWAlwazfiYYTexMYoBAuy', 'encadrant', '0623232323', 'casa', '2026-01-12 13:37:52');

--
-- Indexes for dumped tables
--

--
-- Indexes for table `candidatures`
--
ALTER TABLE `candidatures`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `etudiant_id` (`etudiant_id`,`offre_id`),
  ADD KEY `offre_id` (`offre_id`);

--
-- Indexes for table `entreprises`
--
ALTER TABLE `entreprises`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `email` (`email`);

--
-- Indexes for table `evaluations`
--
ALTER TABLE `evaluations`
  ADD PRIMARY KEY (`id`),
  ADD KEY `stage_id` (`stage_id`);

--
-- Indexes for table `logs_systeme`
--
ALTER TABLE `logs_systeme`
  ADD PRIMARY KEY (`id`),
  ADD KEY `utilisateur_id` (`utilisateur_id`);

--
-- Indexes for table `offres_stage`
--
ALTER TABLE `offres_stage`
  ADD PRIMARY KEY (`id`),
  ADD KEY `entreprise_id` (`entreprise_id`);

--
-- Indexes for table `rapports`
--
ALTER TABLE `rapports`
  ADD PRIMARY KEY (`id`),
  ADD KEY `stage_id` (`stage_id`);

--
-- Indexes for table `stages`
--
ALTER TABLE `stages`
  ADD PRIMARY KEY (`id`),
  ADD KEY `etudiant_id` (`etudiant_id`),
  ADD KEY `entreprise_id` (`entreprise_id`),
  ADD KEY `encadrant_id` (`encadrant_id`),
  ADD KEY `offre_id` (`offre_id`);

--
-- Indexes for table `utilisateurs`
--
ALTER TABLE `utilisateurs`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `email` (`email`);

--
-- AUTO_INCREMENT for dumped tables
--

--
-- AUTO_INCREMENT for table `candidatures`
--
ALTER TABLE `candidatures`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=4;

--
-- AUTO_INCREMENT for table `entreprises`
--
ALTER TABLE `entreprises`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=4;

--
-- AUTO_INCREMENT for table `evaluations`
--
ALTER TABLE `evaluations`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT;

--
-- AUTO_INCREMENT for table `logs_systeme`
--
ALTER TABLE `logs_systeme`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT;

--
-- AUTO_INCREMENT for table `offres_stage`
--
ALTER TABLE `offres_stage`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=5;

--
-- AUTO_INCREMENT for table `rapports`
--
ALTER TABLE `rapports`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT;

--
-- AUTO_INCREMENT for table `stages`
--
ALTER TABLE `stages`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=4;

--
-- AUTO_INCREMENT for table `utilisateurs`
--
ALTER TABLE `utilisateurs`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=4;

--
-- Constraints for dumped tables
--

--
-- Constraints for table `candidatures`
--
ALTER TABLE `candidatures`
  ADD CONSTRAINT `candidatures_ibfk_1` FOREIGN KEY (`etudiant_id`) REFERENCES `utilisateurs` (`id`),
  ADD CONSTRAINT `candidatures_ibfk_2` FOREIGN KEY (`offre_id`) REFERENCES `offres_stage` (`id`);

--
-- Constraints for table `evaluations`
--
ALTER TABLE `evaluations`
  ADD CONSTRAINT `evaluations_ibfk_1` FOREIGN KEY (`stage_id`) REFERENCES `stages` (`id`);

--
-- Constraints for table `logs_systeme`
--
ALTER TABLE `logs_systeme`
  ADD CONSTRAINT `logs_systeme_ibfk_1` FOREIGN KEY (`utilisateur_id`) REFERENCES `utilisateurs` (`id`);

--
-- Constraints for table `offres_stage`
--
ALTER TABLE `offres_stage`
  ADD CONSTRAINT `offres_stage_ibfk_1` FOREIGN KEY (`entreprise_id`) REFERENCES `entreprises` (`id`);

--
-- Constraints for table `rapports`
--
ALTER TABLE `rapports`
  ADD CONSTRAINT `rapports_ibfk_1` FOREIGN KEY (`stage_id`) REFERENCES `stages` (`id`);

--
-- Constraints for table `stages`
--
ALTER TABLE `stages`
  ADD CONSTRAINT `stages_ibfk_1` FOREIGN KEY (`etudiant_id`) REFERENCES `utilisateurs` (`id`),
  ADD CONSTRAINT `stages_ibfk_2` FOREIGN KEY (`entreprise_id`) REFERENCES `entreprises` (`id`),
  ADD CONSTRAINT `stages_ibfk_3` FOREIGN KEY (`encadrant_id`) REFERENCES `utilisateurs` (`id`),
  ADD CONSTRAINT `stages_ibfk_4` FOREIGN KEY (`offre_id`) REFERENCES `offres_stage` (`id`);
COMMIT;

/*!40101 SET CHARACTER_SET_CLIENT=@OLD_CHARACTER_SET_CLIENT */;
/*!40101 SET CHARACTER_SET_RESULTS=@OLD_CHARACTER_SET_RESULTS */;
/*!40101 SET COLLATION_CONNECTION=@OLD_COLLATION_CONNECTION */;
