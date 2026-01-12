 
<?php
include_once __DIR__ . '/../config/db.php';

class OfferModel
{
    public static function all($entreprise_id = null, $statut = null, $search = null)
    {
        $db = DB::IN();
        $stmt = $db->prepare("CALL select_offres_stage(NULL, ?, ?, ?)");
        $stmt->execute([$entreprise_id, $statut, $search]);
        return $stmt->fetchAll(PDO::FETCH_ASSOC);
    }

    public static function find($id)
    {
        $db = DB::IN();
        $stmt = $db->prepare("CALL select_offres_stage(?, NULL, NULL, NULL)");
        $stmt->execute([$id]);
        return $stmt->fetch(PDO::FETCH_ASSOC);
    }

    public static function create(
        $entreprise_id,
        $titre,
        $description = null,
        $duree = null,
        $competences = null,
        $nb_places = 1,
        $statut = 'ouverte'
    ) {
        $db = DB::IN();
        $stmt = $db->prepare("
            CALL insert_offre_stage(?, ?, ?, ?, ?, ?, ?)
        ");
        return $stmt->execute([
            $entreprise_id,
            $titre,
            $description,
            $duree,
            $competences,
            $nb_places,
            $statut
        ]) ? true : false;
    }

    public static function update(
        $id,
        $titre = null,
        $description = null,
        $duree = null,
        $competences = null,
        $nb_places = null,
        $statut = null
    ) {
        $db = DB::IN();
        $stmt = $db->prepare("
            CALL update_offre_stage(?, ?, ?, ?, ?, ?, ?)
        ");
        return $stmt->execute([
            $id,
            $titre,
            $description,
            $duree,
            $competences,
            $nb_places,
            $statut
        ]);
    }

    public static function delete($id)
    {
        $db = DB::IN();
        $stmt = $db->prepare("CALL delete_offre_stage(?)");
        return $stmt->execute([$id]);
    }

    public static function search($search = null, $ville = null, $duree_min = null, $duree_max = null, $statut = null)
    {
        $db = DB::IN();
        $stmt = $db->prepare("CALL search_offres(?, ?, ?, ?, ?)");
        $stmt->execute([$search, $ville, $duree_min, $duree_max, $statut]);
        return $stmt->fetchAll(PDO::FETCH_ASSOC);
    }

    public static function getAvailablePlaces($offre_id)
    {
        $db = DB::IN();
        $stmt = $db->prepare("CALL count_places_disponibles(?)");
        $stmt->execute([$offre_id]);
        $result = $stmt->fetch(PDO::FETCH_ASSOC);
        return $result['places_restantes'] ?? 0;
    }
}
?>