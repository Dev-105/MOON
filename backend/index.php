 
<?php
header("Content-Type: application/json");

// Allow requests from React frontend
header("Access-Control-Allow-Origin: *");
header("Access-Control-Allow-Methods: POST, GET, PUT, DELETE, OPTIONS");
header("Access-Control-Allow-Headers: Content-Type, Authorization");

// Handle preflight requests
if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    http_response_code(200);
    exit();
}

// Include all controllers
require './controller/UserController.php';
require './controller/CompanyController.php';
require './controller/OfferController.php';
require './controller/CandidatureController.php';
require './controller/StageController.php';
require './controller/EvaluationController.php';
require './controller/RapportController.php';
require './controller/LogController.php';

// Get input data
$input = json_decode(file_get_contents('php://input'), true) ?? [];
$method = $_SERVER['REQUEST_METHOD'];

// Also check POST data for form submissions
if ($method === 'POST' && empty($input)) {
    $input = $_POST ?? [];
}

$action = $_GET['action'] ?? null;

switch ($action) {
    // =========================
    // USER ROUTES
    // =========================
    case 'login':
        $email = $input['email'] ?? null;
        $password = $input['password'] ?? null;
        echo UserController::login($email, $password);
        break;
        
    case 'index-user':
        echo UserController::index();
        break;
        
    case 'show-user':
        $id = $input['id'] ?? $_GET['id'] ?? null;
        echo UserController::show($id);
        break;
        
    case 'store-user':
        echo UserController::store(
            $input['first_name'] ?? null,
            $input['last_name'] ?? null,
            $input['email'] ?? null,
            $input['password'] ?? null,
            $input['role'] ?? 'etudiant',
            $input['phone'] ?? null,
            $input['ville'] ?? null
        );
        break;
        
    case 'update-user':
        $id = $input['id'] ?? $_GET['id'] ?? null;
        echo UserController::edit(
            $id,
            $input['first_name'] ?? null,
            $input['last_name'] ?? null,
            $input['email'] ?? null,
            $input['password'] ?? null,
            $input['role'] ?? null,
            $input['phone'] ?? null,
            $input['ville'] ?? null
        );
        break;
        
    case 'delete-user':
        $id = $input['id'] ?? $_GET['id'] ?? null;
        echo UserController::destroy($id);
        break;

    // =========================
    // COMPANY ROUTES
    // =========================
    case 'index-company':
        $search = $_GET['search'] ?? null;
        echo CompanyController::index($search);
        break;
        
    case 'show-company':
        $id = $input['id'] ?? $_GET['id'] ?? null;
        echo CompanyController::show($id);
        break;
        
    case 'store-company':
        echo CompanyController::store(
            $input['nom'] ?? null,
            $input['email'] ?? null,
            $input['password'] ?? null,
            $input['phone'] ?? null,
            $input['ville'] ?? null,
            $input['description'] ?? null
        );
        break;
        
    case 'update-company':
        $id = $input['id'] ?? $_GET['id'] ?? null;
        echo CompanyController::edit(
            $id,
            $input['nom'] ?? null,
            $input['email'] ?? null,
            $input['password'] ?? null,
            $input['phone'] ?? null,
            $input['ville'] ?? null,
            $input['description'] ?? null
        );
        break;
        
    case 'delete-company':
        $id = $input['id'] ?? $_GET['id'] ?? null;
        echo CompanyController::destroy($id);
        break;

    // =========================
    // OFFER ROUTES
    // =========================
    case 'index-offer':
        $entreprise_id = $_GET['entreprise_id'] ?? null;
        $statut = $_GET['statut'] ?? null;
        $search = $_GET['search'] ?? null;
        echo OfferController::index($entreprise_id, $statut, $search);
        break;
        
    case 'show-offer':
        $id = $input['id'] ?? $_GET['id'] ?? null;
        echo OfferController::show($id);
        break;
        
    case 'store-offer':
        echo OfferController::store(
            $input['entreprise_id'] ?? null,
            $input['titre'] ?? null,
            $input['description'] ?? null,
            $input['duree'] ?? null,
            $input['competences'] ?? null,
            $input['nb_places'] ?? 1,
            $input['statut'] ?? 'ouverte'
        );
        break;
        
    case 'update-offer':
        $id = $input['id'] ?? $_GET['id'] ?? null;
        echo OfferController::edit(
            $id,
            $input['titre'] ?? null,
            $input['description'] ?? null,
            $input['duree'] ?? null,
            $input['competences'] ?? null,
            $input['nb_places'] ?? null,
            $input['statut'] ?? null
        );
        break;
        
    case 'delete-offer':
        $id = $input['id'] ?? $_GET['id'] ?? null;
        echo OfferController::destroy($id);
        break;
        
    case 'search-offer':
        echo OfferController::search(
            $input['search'] ?? null,
            $input['ville'] ?? null,
            $input['duree_min'] ?? null,
            $input['duree_max'] ?? null,
            $input['statut'] ?? null
        );
        break;
        
    case 'places-offer':
        $offre_id = $input['offre_id'] ?? $_GET['offre_id'] ?? null;
        echo OfferController::getAvailablePlaces($offre_id);
        break;

    // =========================
    // CANDIDATURE ROUTES
    // =========================
    case 'index-candidature':
        $etudiant_id = $_GET['etudiant_id'] ?? null;
        $offre_id = $_GET['offre_id'] ?? null;
        $statut = $_GET['statut'] ?? null;
        echo CandidatureController::index($etudiant_id, $offre_id, $statut);
        break;
        
    case 'show-candidature':
        $id = $input['id'] ?? $_GET['id'] ?? null;
        echo CandidatureController::show($id);
        break;
        
    case 'store-candidature':
        echo CandidatureController::store(
            $input['etudiant_id'] ?? null,
            $input['offre_id'] ?? null,
            $input['statut'] ?? 'en_attente'
        );
        break;
        
    case 'update-candidature':
        $id = $input['id'] ?? $_GET['id'] ?? null;
        echo CandidatureController::updateStatus($id, $input['statut'] ?? null);
        break;
        
    case 'delete-candidature':
        $id = $input['id'] ?? $_GET['id'] ?? null;
        echo CandidatureController::destroy($id);
        break;
        
    case 'student-candidatures':
        $etudiant_id = $input['etudiant_id'] ?? $_GET['etudiant_id'] ?? null;
        echo CandidatureController::getByStudent($etudiant_id);
        break;
        
    case 'offer-candidatures':
        $offre_id = $input['offre_id'] ?? $_GET['offre_id'] ?? null;
        echo CandidatureController::getByOffer($offre_id);
        break;

    // =========================
    // STAGE ROUTES
    // =========================
    case 'index-stage':
        $etudiant_id = $_GET['etudiant_id'] ?? null;
        $entreprise_id = $_GET['entreprise_id'] ?? null;
        $encadrant_id = $_GET['encadrant_id'] ?? null;
        $etat = $_GET['etat'] ?? null;
        echo StageController::index($etudiant_id, $entreprise_id, $encadrant_id, $etat);
        break;
        
    case 'show-stage':
        $id = $input['id'] ?? $_GET['id'] ?? null;
        echo StageController::show($id);
        break;
        
    case 'store-stage':
        echo StageController::store(
            $input['etudiant_id'] ?? null,
            $input['entreprise_id'] ?? null,
            $input['encadrant_id'] ?? null,
            $input['offre_id'] ?? null,
            $input['date_debut'] ?? null,
            $input['date_fin'] ?? null,
            $input['etat'] ?? 'en_cours'
        );
        break;
        
    case 'update-stage':
        $id = $input['id'] ?? $_GET['id'] ?? null;
        echo StageController::edit(
            $id,
            $input['encadrant_id'] ?? null,
            $input['date_debut'] ?? null,
            $input['date_fin'] ?? null,
            $input['etat'] ?? null,
            $input['note_finale'] ?? null
        );
        break;
        
    case 'delete-stage':
        $id = $input['id'] ?? $_GET['id'] ?? null;
        echo StageController::destroy($id);
        break;
        
    case 'stage-details':
        $stage_id = $input['stage_id'] ?? $_GET['stage_id'] ?? null;
        echo StageController::getDetails($stage_id);
        break;

    // =========================
    // EVALUATION ROUTES
    // =========================
    case 'index-evaluation':
        $stage_id = $_GET['stage_id'] ?? null;
        $type = $_GET['type'] ?? null;
        echo EvaluationController::index($stage_id, $type);
        break;
        
    case 'show-evaluation':
        $id = $input['id'] ?? $_GET['id'] ?? null;
        echo EvaluationController::show($id);
        break;
        
    case 'store-evaluation':
        echo EvaluationController::store(
            $input['stage_id'] ?? null,
            $input['type'] ?? null,
            $input['note'] ?? null,
            $input['commentaire'] ?? null
        );
        break;
        
    case 'update-evaluation':
        $id = $input['id'] ?? $_GET['id'] ?? null;
        echo EvaluationController::edit(
            $id,
            $input['note'] ?? null,
            $input['commentaire'] ?? null
        );
        break;
        
    case 'delete-evaluation':
        $id = $input['id'] ?? $_GET['id'] ?? null;
        echo EvaluationController::destroy($id);
        break;
        
    case 'stage-evaluations':
        $stage_id = $input['stage_id'] ?? $_GET['stage_id'] ?? null;
        echo EvaluationController::getByStage($stage_id);
        break;

    // =========================
    // RAPPORT ROUTES
    // =========================
    case 'index-rapport':
        $stage_id = $_GET['stage_id'] ?? null;
        echo RapportController::index($stage_id);
        break;
        
    case 'show-rapport':
        $id = $input['id'] ?? $_GET['id'] ?? null;
        echo RapportController::show($id);
        break;
        
    case 'store-rapport':
        echo RapportController::store(
            $input['stage_id'] ?? null,
            $input['fichier'] ?? null
        );
        break;
        
    case 'update-rapport':
        $id = $input['id'] ?? $_GET['id'] ?? null;
        echo RapportController::edit(
            $id,
            $input['fichier'] ?? null
        );
        break;
        
    case 'delete-rapport':
        $id = $input['id'] ?? $_GET['id'] ?? null;
        echo RapportController::destroy($id);
        break;

    // =========================
    // LOG ROUTES
    // =========================
    case 'index-log':
        $utilisateur_id = $_GET['utilisateur_id'] ?? null;
        $date_debut = $_GET['date_debut'] ?? null;
        $date_fin = $_GET['date_fin'] ?? null;
        echo LogController::index($utilisateur_id, $date_debut, $date_fin);
        break;
        
    case 'store-log':
        echo LogController::store(
            $input['utilisateur_id'] ?? null,
            $input['action'] ?? null
        );
        break;
        
    case 'delete-log':
        $id = $input['id'] ?? $_GET['id'] ?? null;
        echo LogController::destroy($id);
        break;
        
    case 'statistics':
        echo LogController::getStatistics();
        break;

    default:
        echo json_encode([
            'status' => 'error',
            'message' => 'Invalid action or action not specified',
            'available_actions' => [
                'User: login, index-user, show-user, store-user, update-user, delete-user',
                'Company: index-company, show-company, store-company, update-company, delete-company',
                'Offer: index-offer, show-offer, store-offer, update-offer, delete-offer, search-offer, places-offer',
                'Candidature: index-candidature, show-candidature, store-candidature, update-candidature, delete-candidature, student-candidatures, offer-candidatures',
                'Stage: index-stage, show-stage, store-stage, update-stage, delete-stage, stage-details',
                'Evaluation: index-evaluation, show-evaluation, store-evaluation, update-evaluation, delete-evaluation, stage-evaluations',
                'Rapport: index-rapport, show-rapport, store-rapport, update-rapport, delete-rapport',
                'Log: index-log, store-log, delete-log, statistics'
            ]
        ]);
        break;
}
?>