 
<?php
require_once __DIR__ . '/../model/OfferModel.php';

class OfferController {
    public static function index($entreprise_id = null, $statut = null, $search = null) {
        return json_encode([
            'status' => 'success',
            'data' => OfferModel::all($entreprise_id, $statut, $search)
        ]);
    }

    public static function show($id) {
        $offer = OfferModel::find($id);
        if ($offer) {
            return json_encode(['status'=>'success','data'=>$offer]);
        } else {
            return json_encode(['status'=>'error','message'=>'Offer not found']);
        }
    }

    public static function store($entreprise_id, $titre, $description = null, $duree = null, $competences = null, $nb_places = 1, $statut = 'ouverte') {
        $result = OfferModel::create($entreprise_id, $titre, $description, $duree, $competences, $nb_places, $statut);
        
        return json_encode([
            'status' => $result ? 'success' : 'error',
            'message' => $result ? 'Offer created' : 'Failed to create offer'
        ]);
    }

    public static function edit($id, $titre = null, $description = null, $duree = null, $competences = null, $nb_places = null, $statut = null) {
        $result = OfferModel::update($id, $titre, $description, $duree, $competences, $nb_places, $statut);
        
        return json_encode([
            'status' => $result ? 'success' : 'error',
            'message' => $result ? 'Offer updated' : 'Failed to update offer'
        ]);
    }

    public static function destroy($id) {
        $result = OfferModel::delete($id);
        
        return json_encode([
            'status' => $result ? 'success' : 'error',
            'message' => $result ? 'Offer deleted' : 'Failed to delete offer'
        ]);
    }

    public static function search($search = null, $ville = null, $duree_min = null, $duree_max = null, $statut = null) {
        return json_encode([
            'status' => 'success',
            'data' => OfferModel::search($search, $ville, $duree_min, $duree_max, $statut)
        ]);
    }

    public static function getAvailablePlaces($offre_id) {
        $places = OfferModel::getAvailablePlaces($offre_id);
        return json_encode([
            'status' => 'success',
            'data' => ['places_restantes' => $places]
        ]);
    }
}
?>