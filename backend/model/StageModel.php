 
<?php
include_once __DIR__ . '/../config/db.php';

class StageModel
{
    public static function all($etudiant_id = null, $entreprise_id = null, $encadrant_id = null, $etat = null)
    {
        $db = DB::IN();
        $stmt = $db->prepare("CALL select_stages(NULL, ?, ?, ?, ?)");
        $stmt->execute([$etudiant_id, $entreprise_id, $encadrant_id, $etat]);
        return $stmt->fetchAll(PDO::FETCH_ASSOC);
    }

    public static function find($id)
    {
        $db = DB::IN();
        $stmt = $db->prepare("CALL select_stages(?, NULL, NULL, NULL, NULL)");
        $stmt->execute([$id]);
        return $stmt->fetch(PDO::FETCH_ASSOC);
    }

    public static function create(
        $etudiant_id,
        $entreprise_id,
        $encadrant_id = null,
        $offre_id = null,
        $date_debut = null,
        $date_fin = null,
        $etat = 'en_cours'
    ) {
        $db = DB::IN();
        $stmt = $db->prepare("
            CALL insert_stage(?, ?, ?, ?, ?, ?, ?)
        ");
        return $stmt->execute([
            $etudiant_id,
            $entreprise_id,
            $encadrant_id,
            $offre_id,
            $date_debut,
            $date_fin,
            $etat
        ]) ? true : false;
    }

    public static function update(
        $id,
        $encadrant_id = null,
        $date_debut = null,
        $date_fin = null,
        $etat = null,
        $note_finale = null
    ) {
        $db = DB::IN();
        $stmt = $db->prepare("
            CALL update_stage(?, ?, ?, ?, ?, ?)
        ");
        return $stmt->execute([
            $id,
            $encadrant_id,
            $date_debut,
            $date_fin,
            $etat,
            $note_finale
        ]);
    }

    public static function delete($id)
    {
        $db = DB::IN();
        $stmt = $db->prepare("CALL delete_stage(?)");
        return $stmt->execute([$id]);
    }

    public static function getDetails($stage_id)
    {
        $db = DB::IN();
        $stmt = $db->prepare("CALL get_stage_details(?)");
        $stmt->execute([$stage_id]);
        return $stmt->fetch(PDO::FETCH_ASSOC);
    }
}
?>