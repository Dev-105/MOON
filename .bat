@echo off
echo Creating MAstage Backend Structure...
echo.

REM Create main directories
echo Creating directories...
mkdir backend
cd backend
mkdir config
mkdir model
mkdir controller
mkdir uploads

echo Creating files...

REM Create .htaccess
echo. > .htaccess
echo RewriteEngine On >> .htaccess
echo RewriteCond %%{REQUEST_FILENAME} !-f >> .htaccess
echo RewriteCond %%{REQUEST_FILENAME} !-d >> .htaccess
echo RewriteRule ^(.*)$ index.php [QSA,L] >> .htaccess

REM Create empty files in config directory
echo. > config\db.php

REM Create empty files in model directory
echo. > model\UserModel.php
echo. > model\CompanyModel.php
echo. > model\OfferModel.php
echo. > model\CandidatureModel.php
echo. > model\StageModel.php
echo. > model\EvaluationModel.php
echo. > model\RapportModel.php
echo. > model\LogModel.php

REM Create empty files in controller directory
echo. > controller\UserController.php
echo. > controller\CompanyController.php
echo. > controller\OfferController.php
echo. > controller\CandidatureController.php
echo. > controller\StageController.php
echo. > controller\EvaluationController.php
echo. > controller\RapportController.php
echo. > controller\LogController.php

REM Create empty index.php
echo. > index.php

echo Structure created successfully!
echo.
echo Directory structure:
echo backend\
echo ├── index.php
echo ├── .htaccess
echo ├── uploads\
echo ├── config\
echo │   └── db.php
echo ├── model\
echo │   ├── UserModel.php
echo │   ├── CompanyModel.php
echo │   ├── OfferModel.php
echo │   ├── CandidatureModel.php
echo │   ├── StageModel.php
echo │   ├── EvaluationModel.php
echo │   ├── RapportModel.php
echo │   └── LogModel.php
echo └── controller\
echo     ├── UserController.php
echo     ├── CompanyController.php
echo     ├── OfferController.php
echo     ├── CandidatureController.php
echo     ├── StageController.php
echo     ├── EvaluationController.php
echo     ├── RapportController.php
echo     └── LogController.php
echo.
echo Now copy the code I provided into each file.
echo.
pause